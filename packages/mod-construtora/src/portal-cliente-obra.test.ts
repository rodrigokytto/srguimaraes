import { describe, expect, it } from "vitest";
import {
  abrirChamadoAssistenciaTecnica,
  calcularAvancoGlobalObra,
  type DisciplinaAvancoObra,
} from "./portal-cliente-obra.ts";

describe("Módulo do Portal do Cliente da Obra e Assistência Técnica NBR 15575", () => {
  it("deve calcular avanço físico global ponderado das disciplinas da obra", () => {
    const disciplinas: DisciplinaAvancoObra[] = [
      { id: "1", nome: "Fundação", percentualConcluido: 100, pesoNoGeral: 0.15, status: "concluido" },
      { id: "2", nome: "Estrutura", percentualConcluido: 100, pesoNoGeral: 0.25, status: "concluido" },
      { id: "3", nome: "Alvenaria", percentualConcluido: 60, pesoNoGeral: 0.2, status: "em_andamento" },
      { id: "4", nome: "Instalações", percentualConcluido: 30, pesoNoGeral: 0.2, status: "em_andamento" },
      { id: "5", nome: "Acabamentos", percentualConcluido: 0, pesoNoGeral: 0.2, status: "nao_iniciado" },
    ];

    // 100*0.15 + 100*0.25 + 60*0.2 + 30*0.2 + 0*0.2 = 15 + 25 + 12 + 6 + 0 = 58%
    const avanco = calcularAvancoGlobalObra(disciplinas);
    expect(avanco).toBe(58.0);
  });

  it("deve abrir chamado de assistência técnica procedente se dentro do prazo NBR 15575", () => {
    // Entrega foi em 01/01/2026. Chamado aberto em 01/10/2026 (9 meses decorridos)
    // Infiltração tem garantia de 60 meses (5 anos)
    const chamado = abrirChamadoAssistenciaTecnica({
      unidadeId: "unid-taruma-12",
      unidadeDescricao: "Casa 12",
      clienteNome: "Rodrigo Gonçalves",
      clienteTelefone: "(65) 90000-0001",
      tipoPatologia: "infiltracao_umidade",
      descricaoProblema: "Infiltração na parede do banheiro suite.",
      fotosUrls: ["foto-infiltracao-1.jpg"],
      dataEntregaChaves: "2026-01-01",
      dataAberturaChamado: "2026-10-01",
    });

    expect(chamado.dentroDaGarantia).toBe(true);
    expect(chamado.status).toBe("aberto");
    expect(chamado.protocolo).toMatch(/^AST-2026-\d+/);
    expect(chamado.prazoGarantiaNbr15575Meses).toBe(60);
  });

  it("deve marcar chamado como improcedente se fora do prazo de garantia", () => {
    // Entrega foi em 01/01/2024. Chamado de esquadria aberto em 01/10/2026 (33 meses decorridos)
    // Esquadrias têm garantia de 12 meses (1 ano)
    const chamadoExpirado = abrirChamadoAssistenciaTecnica({
      unidadeId: "unid-taruma-12",
      unidadeDescricao: "Casa 12",
      clienteNome: "Rodrigo Gonçalves",
      clienteTelefone: "(65) 90000-0001",
      tipoPatologia: "esquadria_fechamento",
      descricaoProblema: "Fechadura da porta emperrada.",
      fotosUrls: [],
      dataEntregaChaves: "2024-01-01",
      dataAberturaChamado: "2026-10-01",
    });

    expect(chamadoExpirado.dentroDaGarantia).toBe(false);
    expect(chamadoExpirado.status).toBe("improcedente");
    expect(chamadoExpirado.parecerTecnico).toContain("expirou");
  });
});
