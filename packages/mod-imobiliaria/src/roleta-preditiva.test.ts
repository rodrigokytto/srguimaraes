import { describe, expect, it } from "vitest";
import { type CorretorRoleta, type EntradaDistribuicaoLead, RoletaPreditivaLeads } from "./roleta-preditiva.ts";

const corretoresMock: CorretorRoleta[] = [
  {
    id: "corr-1",
    nome: "Carlos Eduardo",
    email: "carlos@guimaraes.com.br",
    telefone: "65999991111",
    especialidades: ["alto_padrao", "venda"],
    ativoNoPlantao: true,
    leadsEmAberto: 4,
    capacidadeMaximaLeads: 10,
    scoreConversaoHistorico: 88,
  },
  {
    id: "corr-2",
    nome: "Mariana Alencar",
    email: "mariana@guimaraes.com.br",
    telefone: "65999992222",
    especialidades: ["alto_padrao", "venda"],
    ativoNoPlantao: true,
    leadsEmAberto: 1, // Menor carga!
    capacidadeMaximaLeads: 10,
    scoreConversaoHistorico: 92,
  },
  {
    id: "corr-3",
    nome: "João Batista",
    email: "joao@guimaraes.com.br",
    telefone: "65999993333",
    especialidades: ["locacao"],
    ativoNoPlantao: false, // Fora do plantão
    leadsEmAberto: 0,
    capacidadeMaximaLeads: 10,
    scoreConversaoHistorico: 75,
  },
];

const leadNovo: EntradaDistribuicaoLead = {
  leadId: "lead-999",
  protocolo: "CN-2026-999",
  nomeCliente: "Dr. Roberto Silva",
  telefoneCliente: "65998887777",
  tipoInteresse: "alto_padrao",
  valorImovelInteresse: 1200000,
  origem: "zap_vrsync",
  dataHoraChegada: new Date().toISOString(),
};

describe("Roleta Preditiva com SLA e Transbordo", () => {
  it("deve atribuir o lead ao corretor especialista com menor carga ativa", () => {
    const res = RoletaPreditivaLeads.distribuir(leadNovo, corretoresMock);
    expect(res.corretorAtribuido.id).toBe("corr-2");
    expect(res.corretorAtribuido.nome).toBe("Mariana Alencar");
    expect(res.slaPrimeiroContatoMinutos).toBe(15);
    expect(res.transbordoAtivo).toBe(true);
    expect(res.transbordoSubstitutoId).toBe("corr-1");
  });
});
