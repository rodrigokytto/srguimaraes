import { describe, expect, it } from "vitest";
import { cypherVizinhanca, GrafoMemoria } from "./grafo.ts";
import { COORDENADOR, RedeAgentes, type Agente, type EventoRastro, type Executor } from "./rede.ts";

const agentes: Agente[] = [
  { id: "atendimento", nome: "Atendimento", capacidades: ["responder_cliente"] },
  { id: "pre_credito", nome: "Pré-crédito", capacidades: ["simular_financiamento"] },
  { id: "pre_credito_b", nome: "Pré-crédito B", capacidades: ["simular_financiamento"] },
  { id: "analista", nome: "Analista", capacidades: ["analisar"] },
];

/** Atendimento pede uma simulação antes de responder; os outros respondem direto. */
const executor: Executor = async (agente, intencao) => {
  if (agente.id === "atendimento") return { ok: true, saida: "resposta", precisaDe: { intencao: "simular_financiamento", entrada: {} } };
  if (agente.id === "pre_credito_b") return { ok: false, erro: "fora do ar" };
  if (intencao === "simular_financiamento") return { ok: true, saida: { parcela: 2310 }, exigeAprovacao: true };
  return { ok: true, saida: "ok" };
};

describe("rede de agentes", () => {
  it("hierárquica: a dependência volta ao coordenador", async () => {
    const rede = new RedeAgentes(agentes, { conexoesMalha: [["atendimento", "pre_credito"]] });
    const r = await rede.executar("responder_cliente", {}, executor);
    expect(r.resultado.ok).toBe(true);
    expect(r.caminho).toEqual([COORDENADOR, "atendimento", COORDENADOR, "pre_credito"]);
  });

  it("malha: agentes ligados passam o trabalho direto", async () => {
    const rede = new RedeAgentes(agentes, { topologia: "malha", conexoesMalha: [["atendimento", "pre_credito"]] });
    const r = await rede.executar("responder_cliente", {}, executor);
    expect(r.caminho).toEqual([COORDENADOR, "atendimento", "pre_credito"]);
  });

  it("propaga a exigência de aprovação humana da dependência", async () => {
    const rede = new RedeAgentes(agentes);
    const eventos: EventoRastro[] = [];
    rede.ouvir((e) => eventos.push(e));
    const r = await rede.executar("responder_cliente", {}, executor);
    expect(r.resultado.exigeAprovacao).toBe(true);
    expect(eventos.map((e) => e.tipo)).toContain("aprovacao");
    expect(eventos.at(-1)!.tipo).toBe("concluido");
  });

  it("o roteador aprende a evitar o agente que falha", async () => {
    const rede = new RedeAgentes(agentes);
    rede.registrarResultado("simular_financiamento", "pre_credito", false);
    expect(rede.escolher("simular_financiamento").id).toBe("pre_credito_b");
    const r1 = await rede.executar("simular_financiamento", {}, executor); // B falha
    expect(r1.resultado.ok).toBe(false);
    expect(rede.escolher("simular_financiamento").id).toBe("pre_credito"); // empatados em 1/3: vale a ordem de cadastro
    rede.registrarResultado("simular_financiamento", "pre_credito", true);
    expect(rede.escolher("simular_financiamento").id).toBe("pre_credito");
    const r2 = await rede.executar("simular_financiamento", {}, executor);
    expect(r2.resultado.ok).toBe(true);
  });

  it("recusa intenção sem agente e agente com nome reservado", async () => {
    const rede = new RedeAgentes(agentes);
    await expect(rede.executar("voar", {}, executor)).rejects.toThrow(/Nenhum agente/);
    expect(() => new RedeAgentes([{ id: COORDENADOR, nome: "x", capacidades: [] }])).toThrow(/reservado/);
  });
});

describe("grafo do conhecimento", () => {
  const montar = () => {
    const g = new GrafoMemoria();
    g.salvarNo({ id: "mariana", tipo: "pessoa", rotulo: "Mariana Alves" });
    g.salvarNo({ id: "contrato", tipo: "contrato", rotulo: "Contrato 2021-118" });
    g.salvarNo({ id: "imovel", tipo: "imovel", rotulo: "Imóvel alugado" });
    g.salvarNo({ id: "carlos", tipo: "pessoa", rotulo: "Carlos Alves" });
    g.ligar("mariana", "contrato", "ALUGA");
    g.ligar("contrato", "imovel", "SOBRE");
    g.ligar("mariana", "carlos", "CONJUGE");
    return g;
  };

  it("devolve a vizinhança pela profundidade pedida", () => {
    const g = montar();
    expect(g.vizinhanca("mariana", 1).nos.map((n) => n.id).sort()).toEqual(["carlos", "contrato", "mariana"]);
    expect(g.vizinhanca("mariana", 2).nos.map((n) => n.id)).toContain("imovel");
    expect(g.vizinhanca("mariana", 2, ["pessoa"]).nos.map((n) => n.id).sort()).toEqual(["carlos", "mariana"]);
  });

  it("não aceita dado de saúde no grafo do grupo", () => {
    const g = montar();
    expect(() => g.salvarNo({ id: "rx", tipo: "receita_oftalmologica", rotulo: "Receita" })).toThrow(/não pode entrar/);
  });

  it("gera Cypher para o Apache AGE sem injeção no nome do grafo", () => {
    expect(cypherVizinhanca("grupo", 9)).toContain("[r*1..4]");
    expect(() => cypherVizinhanca("x'); DROP TABLE y; --", 1)).toThrow();
  });
});
