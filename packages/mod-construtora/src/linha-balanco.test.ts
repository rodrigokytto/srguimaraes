import { describe, expect, it } from "vitest";
import {
  type AtividadeRitmica,
  calcularLinhaBalanco,
  diferencaDiasUteis,
  somarDiasUteis,
  type UnidadeRepeticao,
} from "./linha-balanco.ts";

describe("Módulo de Linha de Balanço (Line of Balance - LOB)", () => {
  it("deve somar dias úteis corretamente sem contar finais de semana", () => {
    // 2026-11-20 é uma sexta-feira
    const sexta = new Date("2026-11-20T08:00:00Z");
    const segunda = somarDiasUteis(sexta, 1);
    expect(segunda.getDay()).toBe(1); // Segunda-feira

    const quarta = somarDiasUteis(sexta, 3);
    expect(quarta.getDay()).toBe(3); // Quarta-feira
  });

  it("deve calcular a diferença de dias úteis entre duas datas", () => {
    const sexta = new Date("2026-11-20T08:00:00Z");
    const terca = new Date("2026-11-24T08:00:00Z");
    const dias = diferencaDiasUteis(sexta, terca);
    expect(dias).toBe(2); // Segunda e Terça
  });

  it("deve calcular cronograma rítmico para conjunto de 10 casas repetidas", () => {
    const unidades: UnidadeRepeticao[] = Array.from({ length: 10 }, (_, i) => ({
      id: `casa-${i + 1}`,
      nome: `Casa ${String(i + 1).padStart(2, "0")}`,
      sequencia: i + 1,
      setorOuQuadra: "Quadra A",
    }));

    const atividades: AtividadeRitmica[] = [
      {
        id: "fundacao",
        nome: "Fundação e Radier",
        cor: "#2563eb",
        duracaoDiasPorUnidade: 3,
        tamanhoEquipe: 4,
        ritmoUnidadesPorSemana: 2,
        bufferDias: 1,
      },
      {
        id: "alvenaria",
        nome: "Alvenaria Estrutural",
        cor: "#ea580c",
        duracaoDiasPorUnidade: 5,
        tamanhoEquipe: 6,
        ritmoUnidadesPorSemana: 2,
        predecessoraId: "fundacao",
        bufferDias: 2,
      },
      {
        id: "cobertura",
        nome: "Estrutura e Telhado",
        cor: "#16a34a",
        duracaoDiasPorUnidade: 4,
        tamanhoEquipe: 4,
        ritmoUnidadesPorSemana: 2,
        predecessoraId: "alvenaria",
        bufferDias: 1,
      },
    ];

    const resultado = calcularLinhaBalanco({
      obraId: "obra-morada-sol",
      nomeObra: "Residencial Morada do Sol (Tangará da Serra)",
      dataInicio: "2026-11-02T08:00:00Z",
      unidades,
      atividades,
    });

    expect(resultado.totalUnidades).toBe(10);
    expect(resultado.atividades.length).toBe(3);
    expect(resultado.atividades[0]!.pontos.length).toBe(10);
    expect(resultado.duracaoTotalDiasCorridos).toBeGreaterThan(30);
    expect(resultado.taxaRendimentoMedioGeral).toBeGreaterThan(0);
    expect(resultado.resumoProdutividade.gargaloAtividadeNome).toBeDefined();
  });

  it("deve alertar sobreposição de frentes e ritmo convergente", () => {
    const unidades: UnidadeRepeticao[] = [
      { id: "c1", nome: "Casa 01", sequencia: 1 },
      { id: "c2", nome: "Casa 02", sequencia: 2 },
      { id: "c3", nome: "Casa 03", sequencia: 3 },
    ];

    const atividades: AtividadeRitmica[] = [
      {
        id: "ativ1",
        nome: "Alvenaria Lenta",
        cor: "#ea580c",
        duracaoDiasPorUnidade: 6,
        tamanhoEquipe: 2,
        ritmoUnidadesPorSemana: 1, // Lento
        bufferDias: 1,
      },
      {
        id: "ativ2",
        nome: "Pintura Muito Rápida",
        cor: "#16a34a",
        duracaoDiasPorUnidade: 1,
        tamanhoEquipe: 10,
        ritmoUnidadesPorSemana: 4, // Muito rápido: convergência e risco de colisão
        predecessoraId: "ativ1",
        bufferDias: 0,
      },
    ];

    const resultado = calcularLinhaBalanco({
      obraId: "obra-teste",
      nomeObra: "Teste Colisão",
      dataInicio: "2026-11-02T08:00:00Z",
      unidades,
      atividades,
    });

    expect(resultado.conflitosDetectados.length).toBeGreaterThan(0);
    expect(resultado.conflitosDetectados.some((c) => c.tipoConflito === "ritmo_convergente_risco_colisao")).toBe(true);
  });
});
