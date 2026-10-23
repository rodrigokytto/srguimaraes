import { describe, expect, it } from "vitest";
import { arquivoOma, diasUteisEntre, prazoSugerido, situacaoDaEtapa, somarDiasUteis } from "./laboratorio.ts";
import type { OlhoRascunho } from "./leitura-receita.ts";
import { conferirArquivo, extrairJson, normalizarLeitura } from "./leitura-receita.ts";
import {
  centragem,
  compararMateriais,
  conferirReceita,
  equivalenteEsferico,
  formaNegativa,
  potenciaNoMeridiano,
  prismaPrentice,
  tipoDeLente,
  transpor,
} from "./optica.ts";

describe("óptica oftálmica", () => {
  it("transpõe o cilindro sem mudar a lente e volta ao original", () => {
    expect(transpor({ esferico: -2, cilindrico: 1, eixo: 30 })).toEqual({ esferico: -1, cilindrico: -1, eixo: 120 });
    expect(transpor({ esferico: -1, cilindrico: -1, eixo: 120 })).toEqual({ esferico: -2, cilindrico: 1, eixo: 30 });
    expect(transpor({ esferico: 1.5, cilindrico: 0.75, eixo: 90 }).eixo).toBe(180);
    expect(formaNegativa({ esferico: -2, cilindrico: -0.5, eixo: 10 })).toEqual({
      esferico: -2,
      cilindrico: -0.5,
      eixo: 10,
    });
  });

  it("equivalente esférico, potência no meridiano e Prentice", () => {
    expect(equivalenteEsferico({ esferico: -2, cilindrico: -0.75 })).toEqual({ exato: -2.375, noPasso: -2.25 });
    expect(potenciaNoMeridiano({ esferico: -2, cilindrico: -1, eixo: 180 }, 90)).toBe(-3);
    expect(potenciaNoMeridiano({ esferico: -2, cilindrico: -1, eixo: 180 }, 180)).toBe(-2);
    // 4 D com 5 mm de descentração = 2 Δ.
    expect(prismaPrentice(-4, 5)).toBe(2);
  });

  it("centragem e espessura por material: índice maior afina a borda da lente negativa", () => {
    const c = centragem({ aroHorizontalMm: 52, ponteMm: 18, diagonalMaiorMm: 55, dnpMm: 31 });
    expect(c).toEqual({ descentracaoMm: 4, diametroMinimoMm: 65 });
    const materiais = compararMateriais({ esferico: -4, cilindrico: -1 }, 55, c.descentracaoMm);
    const resina = materiais.find((m) => m.indice === 1.5)!;
    const alto = materiais.find((m) => m.indice === 1.74)!;
    expect(resina.bordaMm).toBeGreaterThan(alto.bordaMm);
    expect(alto.centroMm).toBe(1.2);
    const positiva = compararMateriais({ esferico: 3, cilindrico: 0 }, 50, 0).find((m) => m.indice === 1.5)!;
    expect(positiva.bordaMm).toBe(1);
    expect(positiva.centroMm).toBe(2.9);
  });

  it("conferência aponta digitação e coerência, sem julgar a prescrição", () => {
    const od = { esferico: -1.3, cilindrico: 0.5, eixo: 90, adicao: 2, dnp: 31, altura: null };
    const oe = { esferico: -1.25, cilindrico: -0.5, eixo: 181, adicao: 1.75, dnp: 36, altura: 20 };
    const textos = conferirReceita({
      olhoDireito: od,
      olhoEsquerdo: oe,
      validade: "2026-01-01",
      hoje: "2026-10-22",
    }).map((a) => a.texto);
    expect(textos).toContain("OD: esférico fora do passo de 0,25 D.");
    expect(textos).toContain("OE: eixo precisa ser inteiro entre 0 e 180.");
    expect(textos.some((t) => t.startsWith("OD: cilíndrico positivo. Em forma negativa: −0,80"))).toBe(true);
    expect(textos).toContain("Adição diferente entre os olhos: confira, é incomum.");
    expect(textos).toContain("OD: lente com adição pede altura de montagem, medida na loja.");
    expect(textos).toContain("DNP muito diferente entre os olhos: confira a medida.");
    expect(textos).toContain("Receita vencida: oriente o cliente a renovar com o profissional.");
    expect(tipoDeLente(od, oe)).toBe("multifocal");
    expect(tipoDeLente({ adicao: null }, { adicao: 0 })).toBe("monofocal");
  });
});

describe("leitura de receita por IA", () => {
  const hoje = "2026-10-22";
  it("normaliza a resposta do modelo: vírgula, sinal, plano, perto→adição e DP total", () => {
    const saida = `Aqui está:\n\`\`\`json\n${JSON.stringify({
      legivel: true,
      dataExame: "2026-09-10",
      profissional: { nome: "Dra. Exemplo", registro: "CRM-MT 1234" },
      olhoDireito: { esferico: "-2,25", cilindrico: "-0,50", eixo: "180°" },
      olhoEsquerdo: { esferico: "PL", cilindrico: null, eixo: null },
      perto: { olhoDireito: { esferico: "+0,25" }, olhoEsquerdo: { esferico: "+2,50" } },
      dnpTotal: 63,
      ilegiveis: [],
    })}\n\`\`\``;
    const r = normalizarLeitura(saida, hoje);
    const olhoLido: OlhoRascunho = r.olhoDireito;
    expect(olhoLido).toMatchObject({ esferico: -2.25, cilindrico: -0.5, eixo: 180, adicao: 2.5, dnp: 31.5 });
    expect(r.olhoEsquerdo).toMatchObject({ esferico: 0, cilindrico: 0, eixo: 0, adicao: 2.5, dnp: 31.5 });
    expect(r.ajustes.some((a) => a.includes("DP total 63 mm dividida"))).toBe(true);
    expect(r.ajustes.some((a) => a.includes("adição 2.50 calculada"))).toBe(true);
    expect(r.pendentes).not.toContain("profissional");
    expect(r.legivel).toBe(true);
    // Multifocal sem altura: alerta para medir na loja.
    expect(r.alertas.some((a) => a.texto.includes("altura de montagem"))).toBe(true);
  });

  it("nunca preenche o que não foi lido e arredonda ao passo avisando", () => {
    const r = normalizarLeitura(
      { olhoDireito: { esferico: -1.3, eixo: 400 }, olhoEsquerdo: null, ilegiveis: ["OE esferico"] },
      hoje,
    );
    expect(r.olhoDireito.esferico).toBe(-1.25);
    expect(r.ajustes[0]).toContain("arredondado");
    expect(r.olhoDireito.eixo).toBeNull();
    expect(r.pendentes).toEqual(
      expect.arrayContaining(["OD eixo", "OE esferico", "OE cilindrico", "data do exame", "profissional"]),
    );
    expect(r.olhoEsquerdo.esferico).toBeNull();
  });

  it("recusa o que não é JSON e arquivo que não é foto", () => {
    expect(() => extrairJson("não consegui ler")).toThrow("JSON");
    expect(() => conferirArquivo(new Uint8Array(2000), "image/jpeg")).toThrow("JPEG, PNG ou WebP");
    const png = new Uint8Array(2000);
    png.set([0x89, 0x50, 0x4e, 0x47]);
    expect(() => conferirArquivo(png, "image/jpeg")).toThrow("não confere");
    expect(conferirArquivo(png, "image/png").mime).toBe("image/png");
  });
});

describe("laboratório", () => {
  it("conta dias úteis pulando fim de semana e feriado nacional", () => {
    // De 22/10 a 09/11 há 11 dias úteis (02/11, Finados, não conta). 2026-11-13 é sexta; 2026-11-15 (domingo) e 2026-11-20 (sexta, Consciência Negra) são feriados.
    expect(somarDiasUteis("2026-11-13", 1)).toBe("2026-11-16");
    expect(somarDiasUteis("2026-11-19", 1)).toBe("2026-11-23");
    expect(diasUteisEntre("2026-11-13", "2026-11-23")).toBe(5);
    expect(prazoSugerido("2026-10-22", { prazoMonofocalDias: 4, prazoMultifocalDias: 9 }, "multifocal")).toEqual({
      data: "2026-11-09",
      diasUteis: 11,
    });
  });

  it("aponta OS parada no laboratório e óculos prontos não retirados", () => {
    const os = (status: "enviada_laboratorio" | "conferida", em: string) => ({
      status,
      criadaEm: "2026-10-01T12:00:00.000Z",
      historico: [{ acao: status, autor: "a", em }],
    });
    expect(situacaoDaEtapa(os("enviada_laboratorio", "2026-10-12T12:00:00.000Z"), "2026-10-22", 4)).toMatchObject({
      parada: true,
      dias: 8,
      limite: 4,
    });
    expect(situacaoDaEtapa(os("conferida", "2026-10-20T12:00:00.000Z"), "2026-10-22", 4)).toMatchObject({
      parada: false,
      dias: 2,
    });
    expect(situacaoDaEtapa(os("conferida", "2026-10-10T12:00:00.000Z"), "2026-10-22", 4)?.texto).toContain(
      "não retirou",
    );
  });

  it("arquivo OMA leva só protocolo, grau e medidas", () => {
    const oma = arquivoOma({
      protocolo: "OS-2026-000007",
      od: { esferico: -2, cilindrico: -0.5, eixo: 180, adicao: 2, dnp: 31.5, altura: 20 },
      oe: { esferico: -1.75, cilindrico: 0, eixo: 0, adicao: 2, dnp: 31, altura: 20 },
      medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
      lentes: [{ codigo: "LEN-002", descricao: "Multifocal" }],
    });
    expect(oma.split("\r\n")).toEqual([
      "JOB=OS-2026-000007",
      "DO=B",
      "SPH=-2.00;-1.75",
      "CYL=-0.50;0.00",
      "AX=180;0",
      "ADD=2.00;2.00",
      "IPD=31.5;31.0",
      "SEGHT=20.0;20.0",
      "HBOX=52.0;52.0",
      "VBOX=38.0;38.0",
      "DBL=18.0",
      "FED=55.0;55.0",
      "LNAM=LEN-002;LEN-002",
      "",
    ]);
  });
});
