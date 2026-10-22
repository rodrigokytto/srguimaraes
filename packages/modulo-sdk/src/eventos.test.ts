import { describe, expect, it } from "vitest";
import { BarramentoOutbox, type DiarioEventos, type TransacaoDiarioEventos } from "./eventos.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";

class DiarioTeste implements DiarioEventos {
  private readonly dados = new Map<string, Map<string, { tipo: string; id: string; valor: unknown }>>();

  async transacao<T>(tenantId: string, executar: (tx: TransacaoDiarioEventos) => Promise<T>): Promise<T> {
    const atual = this.dados.get(tenantId) ?? new Map();
    const resultado = await executar({
      obter: async <V>(tipo: string, id: string) =>
        structuredClone(atual.get(JSON.stringify([tipo, id]))?.valor ?? null) as V | null,
      listar: async <V>(tipo: string) =>
        [...atual.values()].filter((linha) => linha.tipo === tipo).map((linha) => structuredClone(linha.valor) as V),
      salvar: async <V>(tipo: string, id: string, _empresaId: string | null, valor: V) => {
        atual.set(JSON.stringify([tipo, id]), { tipo, id, valor: structuredClone(valor) });
      },
    });
    this.dados.set(tenantId, atual);
    return resultado;
  }
}

describe("barramento com outbox", () => {
  it("grava envelope versionado antes de entregar e mantém a proveniência", async () => {
    const diario = new DiarioTeste();
    const eventos = new BarramentoOutbox(diario, () => new Date("2026-10-21T15:00:00Z"));
    const recebidos: unknown[] = [];
    eventos.assinar("produto.salvo", (e) => void recebidos.push(e));
    const publicado = await eventos.publicar(
      "produto.salvo",
      TENANT,
      { produtoId: "p1", preco: 100 },
      { aggregateId: "p1", correlationId: "corr-1", proveniencia: { sistema: "pdv", registroId: "p1", versao: "7" } },
    );
    expect(publicado.versao).toBe(1);
    expect(publicado.aggregateId).toBe("p1");
    expect(recebidos).toHaveLength(1);
    const salvo = await diario.transacao(TENANT, (tx) => tx.obter<Record<string, unknown>>("outbox", publicado.id));
    expect(salvo).toMatchObject({ estado: "entregue", tentativas: 0, evento: { tipo: "produto.salvo" } });
  });

  it("marca falha, incrementa tentativa no replay e isola tenants", async () => {
    const diario = new DiarioTeste();
    const eventos = new BarramentoOutbox(diario);
    let chamadas = 0;
    eventos.assinar("obra.criada", () => {
      chamadas++;
      if (chamadas === 1) throw new Error("consumidor indisponível");
    });
    await expect(eventos.publicar("obra.criada", TENANT, { obraId: "o1" })).rejects.toThrow("consumidor indisponível");
    const falho = await eventos.pendentes(TENANT);
    expect(falho).toHaveLength(1);
    expect(falho[0]!.estado).toBe("falhou");
    expect((await eventos.pendentes("00000000-0000-4000-8000-000000000099")).length).toBe(0);
    expect(await eventos.reprocessar(TENANT)).toEqual({ selecionados: 1, entregues: 1, falhas: 0 });
    const registro = await diario.transacao(TENANT, (tx) => tx.listar<Record<string, unknown>>("outbox"));
    expect(registro[0]).toMatchObject({ estado: "entregue", tentativas: 1 });
  });

  it("não entrega novamente um id já concluído e rejeita colisão de conteúdo", async () => {
    const diario = new DiarioTeste();
    const eventos = new BarramentoOutbox(diario);
    let chamadas = 0;
    eventos.assinar("lead.criado", () => void chamadas++);
    const opcoes = { id: "evento-estavel-1", ocorridoEm: "2026-10-21T15:00:00.000Z" };
    await eventos.publicar("lead.criado", TENANT, { leadId: "l1" }, opcoes);
    await eventos.publicar("lead.criado", TENANT, { leadId: "l1" }, opcoes);
    expect(chamadas).toBe(1);
    await expect(eventos.publicar("lead.criado", TENANT, { leadId: "outro" }, opcoes)).rejects.toThrow(
      /outro conteúdo/,
    );
  });
});
