import { describe, expect, it } from "vitest";
import {
  avaliarConformidadeFvs,
  calcularAvancoGlobalMedicao,
  conferirRegistroCampo,
  hashRegistroCampo,
  type ItemInspecaoFvs,
  type RegistroCampo,
  RegistroCampoSchema,
} from "./app-campo-inspecoes.ts";

describe("Módulo de App de Campo e Inspeções PBQP-H", () => {
  it("deve avaliar FVS como aprovado quando todos os itens forem conformes", () => {
    const itens: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Nivelamento", criterioAceitacao: "< 3mm", resultado: "conforme" },
      { id: "2", descricao: "Prumo", criterioAceitacao: "< 2mm", resultado: "conforme" },
      { id: "3", descricao: "Junta de argamassa", criterioAceitacao: "10-15mm", resultado: "conforme" },
    ];
    expect(avaliarConformidadeFvs(itens)).toBe("aprovado");
  });

  it("deve avaliar FVS com ressalvas ou reprovado crítico conforme quantidade de não conformidades", () => {
    const comRessalva: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Nivelamento", criterioAceitacao: "< 3mm", resultado: "conforme" },
      { id: "2", descricao: "Prumo", criterioAceitacao: "< 2mm", resultado: "nao_conforme" },
    ];
    expect(avaliarConformidadeFvs(comRessalva)).toBe("reprovado_com_ressalvas");

    const critico: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Item 1", criterioAceitacao: "crit", resultado: "nao_conforme" },
      { id: "2", descricao: "Item 2", criterioAceitacao: "crit", resultado: "nao_conforme" },
      { id: "3", descricao: "Item 3", criterioAceitacao: "crit", resultado: "nao_conforme" },
    ];
    expect(avaliarConformidadeFvs(critico)).toBe("reprovado_critico");
  });

  it("deve calcular avanço físico ponderado de medição de campo", () => {
    const avanco = calcularAvancoGlobalMedicao(
      [
        {
          etapaId: "fundacao",
          etapaDescricao: "Fundação",
          unidadeMedida: "m³",
          quantidadePrevistaTotal: 100,
          quantidadeMedidaAnterior: 50,
          quantidadeMedidaPeriodo: 50,
          quantidadeAcumulada: 100, // 100%
          percentualFisicoEtapa: 100,
          fotosComprovacao: ["foto1.jpg"],
        },
        {
          etapaId: "alvenaria",
          etapaDescricao: "Alvenaria",
          unidadeMedida: "m²",
          quantidadePrevistaTotal: 200,
          quantidadeMedidaAnterior: 0,
          quantidadeMedidaPeriodo: 100,
          quantidadeAcumulada: 100, // 50%
          percentualFisicoEtapa: 50,
          fotosComprovacao: ["foto2.jpg"],
        },
      ],
      { fundacao: 0.3, alvenaria: 0.7 },
    );

    // 100% * 0.3 + 50% * 0.7 = 30 + 35 = 65%
    expect(avanco).toBe(65);
  });

  it("confere a assinatura SHA-256 do registro feito no aparelho e recusa conteúdo alterado", () => {
    const conteudo = {
      id: "6f1c1c3e-8f5a-4b7e-9a51-0c2d4e6f8a10",
      obraId: "obra-1",
      servico: "Alvenaria de vedação",
      local: "Casa 04",
      itens: [
        { descricao: "Prumo", criterio: "até 3 mm", resultado: "conforme" as const, observacao: "" },
        { descricao: "Junta", criterio: "10 a 15 mm", resultado: "nao_conforme" as const, observacao: "18 mm" },
      ],
      observacoes: "",
      inspecionadoEm: "2026-11-27T13:00:00.000Z",
    };
    const assinante = { nome: "Inspetor Sintético", registro: null, assinadoEm: "2026-11-27T13:05:00.000Z" };
    const sha256 = hashRegistroCampo({ tipo: "fvs", conteudo, assinatura: assinante });
    // Mesmo vetor conferido pelo app offline (apps/site-imobiliaria/src/pwa/fvs-campo.test.ts).
    expect(sha256).toBe(VETOR_FVS);
    const registro: RegistroCampo = RegistroCampoSchema.parse({
      tipo: "fvs",
      conteudo,
      assinatura: { ...assinante, sha256 },
    });
    expect(conferirRegistroCampo(registro)).toEqual({ valido: true, sha256, statusFvs: "reprovado_com_ressalvas" });
    const alterado = structuredClone(registro);
    if (alterado.tipo === "fvs") alterado.conteudo.itens[1]!.resultado = "conforme";
    expect(conferirRegistroCampo(alterado).valido).toBe(false);
  });
});

const VETOR_FVS = "addf2305dfc85672be7e2f8529801f3120a7dcce0041e432e59bb6dc9ef2231a";
