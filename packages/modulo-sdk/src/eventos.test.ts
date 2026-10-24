import { describe, expect, it } from "vitest";
import {
  BarramentoOutbox,
  type DiarioEventos,
  novoEvento,
  type RegistroOutbox,
  type TransacaoDiarioEventos,
} from "./eventos.ts";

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
  it("após reinício repete somente o consumidor sem confirmação e não descarta destinatário ausente", async () => {
    const diario = new DiarioTeste();
    const primeiro = new BarramentoOutbox(diario);
    let chamadasA = 0;
    let chamadasB = 0;
    primeiro.assinar(
      "pedido",
      () => {
        chamadasA++;
      },
      "crm:pedido",
    );
    primeiro.assinar(
      "pedido",
      () => {
        chamadasB++;
        throw new Error("Falha simulada");
      },
      "dados:pedido",
    );
    await expect(primeiro.publicar("pedido", TENANT, {}, { id: "pedido-ack" })).rejects.toThrow();
    const ausente = new BarramentoOutbox(diario);
    ausente.assinar(
      "pedido",
      () => {
        chamadasA++;
      },
      "crm:pedido",
    );
    expect(await ausente.reprocessar(TENANT)).toMatchObject({ falhas: 1 });
    const reiniciado = new BarramentoOutbox(diario);
    reiniciado.assinar(
      "pedido",
      () => {
        chamadasB++;
      },
      "dados:pedido",
    );
    reiniciado.assinar(
      "pedido",
      () => {
        chamadasA++;
      },
      "crm:pedido",
    );
    expect(await reiniciado.reprocessar(TENANT)).toMatchObject({ entregues: 1 });
    expect(chamadasA).toBe(1);
    expect(chamadasB).toBe(2);
  });
  it("resultado de executor com lease vencida não sobrescreve a entrega recuperada", async () => {
    const diario = new DiarioTeste();
    let momento = new Date("2026-10-22T12:00:00Z");
    const eventos = new BarramentoOutbox(diario, () => momento);
    let iniciou!: () => void;
    let falhar!: () => void;
    const inicio = new Promise<void>((resolve) => {
      iniciou = resolve;
    });
    const espera = new Promise<void>((resolve) => {
      falhar = resolve;
    });
    let chamadas = 0;
    eventos.assinar("pedido.criado", async () => {
      chamadas++;
      if (chamadas === 1) {
        iniciou();
        await espera;
        throw new Error("Executor antigo falhou");
      }
    });
    const antiga = eventos.publicar("pedido.criado", TENANT, {}, { id: "lease-antiga" });
    const erroAntigo = expect(antiga).rejects.toThrow("Executor antigo falhou");
    await inicio;
    momento = new Date("2026-10-22T12:06:00Z");
    expect(await eventos.reprocessar(TENANT)).toMatchObject({ entregues: 1 });
    falhar();
    await erroAntigo;
    expect(await diario.transacao(TENANT, (tx) => tx.obter("outbox", "lease-antiga"))).toMatchObject({
      estado: "entregue",
      erro: null,
    });
  });
  it("recupera processamento abandonado sem tomar uma reserva ainda válida", async () => {
    const diario = new DiarioTeste();
    const momento = new Date("2026-10-22T12:00:00Z");
    for (const [id, atualizadoEm] of [
      ["abandonado", "2026-10-22T11:00:00Z"],
      ["ativo", momento.toISOString()],
    ]) {
      await diario.transacao(TENANT, (tx) =>
        tx.salvar("outbox", id!, null, {
          evento: novoEvento("lead.criado", TENANT, { leadId: id }, { id }),
          estado: "processando",
          tentativas: 1,
          erro: null,
          criadoEm: "2026-10-22T10:00:00Z",
          atualizadoEm: atualizadoEm!,
        } satisfies RegistroOutbox),
      );
    }
    const eventos = new BarramentoOutbox(diario, () => momento);
    const recebidos: string[] = [];
    eventos.assinar("lead.criado", (e) => {
      recebidos.push(e.id);
    });
    expect(await eventos.reprocessar(TENANT)).toEqual({ selecionados: 1, entregues: 1, falhas: 0 });
    expect(recebidos).toEqual(["abandonado"]);
    expect(await diario.transacao(TENANT, (tx) => tx.obter("outbox", "ativo"))).toMatchObject({
      estado: "processando",
    });
  });

  it("republicação durante entrega não chama o consumidor novamente", async () => {
    const diario = new DiarioTeste();
    const eventos = new BarramentoOutbox(diario);
    let liberar!: () => void;
    let iniciou!: () => void;
    const inicio = new Promise<void>((resolve) => {
      iniciou = resolve;
    });
    const espera = new Promise<void>((resolve) => {
      liberar = resolve;
    });
    let chamadas = 0;
    eventos.assinar("lead.criado", async () => {
      chamadas++;
      iniciou();
      await espera;
    });
    const primeira = eventos.publicar("lead.criado", TENANT, { leadId: "l1" }, { id: "em-curso" });
    await inicio;
    const segunda = eventos.publicar("lead.criado", TENANT, { leadId: "l1" }, { id: "em-curso" });
    liberar();
    await Promise.all([primeira, segunda]);
    expect(chamadas).toBe(1);
  });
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

it("replay restrito filtra o tipo antes do limite e preserva os demais eventos", async () => {
  const diario = new DiarioTeste();
  const eventos = new BarramentoOutbox(diario);
  let falhar = true;
  const chamadas: string[] = [];
  for (const tipo of ["externo", "pedido"])
    eventos.assinar(tipo, () => {
      if (falhar) throw Error("Falha fictícia");
      chamadas.push(tipo);
    });
  for (const tipo of ["externo", "pedido"]) await expect(eventos.publicar(tipo, TENANT, {})).rejects.toThrow();
  falhar = false;
  expect(await eventos.reprocessar(TENANT, 1, ["pedido"])).toMatchObject({ selecionados: 1, entregues: 1 });
  expect(chamadas).toEqual(["pedido"]);
  expect((await eventos.pendentes(TENANT)).map((r) => r.evento.tipo)).toEqual(["externo"]);
});
