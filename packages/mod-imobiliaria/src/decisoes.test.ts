import { describe, expect, it } from "vitest";
import { type PrioridadePedido, priorizarPedidos } from "./decisoes.ts";
import type { Lead } from "./tipos.ts";
import { anonimizarPedido } from "./titular.ts";

const agora = new Date("2026-10-21T15:00:00Z");
function pedido(id: string, horas: number, campos: Partial<Lead> = {}): Lead {
  return {
    id,
    protocolo: `CN-${id}`,
    tenantId: "t",
    empresaId: "e",
    tipo: "contato",
    status: "novo",
    imovelId: null,
    imovelCodigo: null,
    nome: "Teste",
    telefone: "",
    email: null,
    mensagem: null,
    visita: null,
    proposta: null,
    encomenda: null,
    anuncio: null,
    consentimentoContato: true,
    consentimentoGrupo: false,
    origem: "site",
    utm: null,
    responsavelId: null,
    observacoesInternas: null,
    criadoEm: new Date(agora.getTime() - horas * 3600000),
    atualizadoEm: new Date(agora.getTime() - horas * 3600000),
    ...campos,
  };
}
const calcular = (leads: Lead[]) => priorizarPedidos(leads, { tenantId: "t", empresaId: "e", agora });
describe("prioridades operacionais", () => {
  it("usa prazo explícito, respeita o dia de Cuiabá e deixa ações concluídas fora do alarme", () => {
    const base = pedido("a", 1, { status: "em_atendimento", responsavelId: "equipe" });
    const tarefa = {
      id: "t",
      descricao: "Conferir opções",
      prazo: new Date("2026-10-21T16:00:00Z"),
      concluidaEm: null,
    };
    expect(anonimizarPedido({ ...base, proximaAcao: tarefa }, agora).proximaAcao).toBeNull();
    expect(calcular([{ ...base, proximaAcao: tarefa }]).itens[0]?.regra).toBe("acao_hoje");
    expect(
      calcular([{ ...base, proximaAcao: { ...tarefa, prazo: new Date("2026-10-21T14:00:00Z") } }]).itens[0]?.regra,
    ).toBe("acao_vencida");
    expect(calcular([{ ...base, proximaAcao: { ...tarefa, concluidaEm: agora } }]).total).toBe(0);
    // 02h UTC do dia seguinte ainda é hoje em Cuiabá.
    expect(
      calcular([{ ...base, proximaAcao: { ...tarefa, prazo: new Date("2026-10-22T02:00:00Z") } }]).itens[0]?.regra,
    ).toBe("acao_hoje");
    expect(calcular([{ ...base, proximaAcao: { ...tarefa, prazo: new Date("2026-10-22T05:00:00Z") } }]).total).toBe(0);
  });
  it("ordena pela urgência e depois pelo pedido mais antigo, sem pontuação preditiva", () => {
    const r = calcular([pedido("recente", 1), pedido("antigo", 8), pedido("atrasado", 3)]);
    expect(r.itens.map((x: PrioridadePedido) => x.pedidoId)).toEqual(["antigo", "atrasado", "recente"]);
    expect(r.itens[0]).toMatchObject({
      regra: "primeira_resposta_atrasada",
      urgencia: "alta",
      responsavelId: null,
      evidencia: "Pedido novo há 8 horas; referência operacional: 2 horas corridas.",
    });
    expect(JSON.stringify(r)).not.toContain("telefone");
  });
  it("não mistura tenants, empresas nem pedidos encerrados", () => {
    expect(
      calcular([
        pedido("outro", 3, { tenantId: "outro" }),
        pedido("empresa", 3, { empresaId: "outra" }),
        pedido("ganho", 3, { status: "ganho" }),
        pedido("perdido", 3, { status: "perdido" }),
      ]).total,
    ).toBe(0);
  });
  it("uma proposta parada ganha uma única prioridade e preserva o responsável", () => {
    const r = calcular([pedido("p", 49, { status: "proposta", responsavelId: "equipe-1" })]);
    expect(r.itens).toHaveLength(1);
    expect(r.itens[0]).toMatchObject({ regra: "proposta_parada", responsavelId: "equipe-1", acao: "Revisar proposta" });
  });
  it("não confunde preferência de visita com confirmação nem atualização com contato", () => {
    const r = calcular([
      pedido("v", 4, { status: "em_atendimento", tipo: "visita", visita: { data: "2026-10-22", periodo: "manha" } }),
      pedido("c", 49, { status: "visita_agendada", responsavelId: "r" }),
    ]);
    expect(r.itens.find((x) => x.pedidoId === "v")?.regra).toBe("confirmar_visita");
    expect(r.itens.find((x) => x.pedidoId === "c")?.motivo).toContain("registro");
  });
  it("limita a exibição, preserva total e desempata de maneira estável", () => {
    const r = calcular(Array.from({ length: 65 }, (_, n) => pedido(String(n).padStart(3, "0"), 4)));
    expect(r.total).toBe(65);
    expect(r.itens).toHaveLength(50);
    expect(r.itens[0]?.pedidoId).toBe("000");
  });
  it("não usa datas futuras ou inválidas para afirmar atraso", () => {
    const r = calcular([pedido("futuro", -5), pedido("invalido", 1, { criadoEm: new Date("inválido") })]);
    expect(r.itens.every((x) => x.urgencia !== "alta")).toBe(true);
  });
});
