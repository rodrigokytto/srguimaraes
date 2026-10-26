import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { FalhaTransporteEmail } from "./falha-email.ts";
import { CaixaSaida, enfileirarDocumento, type MensagemFiscal } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const mensagem: MensagemFiscal = {
  assunto: "Recibo fictício",
  texto: "Documento de teste",
  anexos: [{ nome: "recibo.pdf", tipo: "application/pdf", base64: Buffer.from("%PDF-teste").toString("base64") }],
};
const referencia = {
  empresaId: E,
  tipo: "recibo" as const,
  documentoId: "documento-teste",
  destinatario: { nome: "Pessoa fictícia", email: "teste@example.invalid" },
  autor: "teste",
};
const preparar = async () => mensagem;

describe("Caixa de saída fiscal", () => {
  it("encerra falhas temporárias após cinco tentativas sem criar nova chave", async () => {
    const repo = new RegistrosMemoria();
    let agora = new Date("2026-10-26T14:00:00Z");
    const enviar = vi.fn(async () => {
      throw new FalhaTransporteEmail("temporaria");
    });
    const caixa = new CaixaSaida(repo, {
      preparar,
      agora: () => agora,
      transporte: {
        nome: "resend",
        identidade: "conta",
        janelaIdempotenciaMs: 23 * 60 * 60_000,
        disponivel: () => true,
        enviar,
      },
    });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia, agora));
    for (let i = 0; i < 7; i++) {
      await caixa.processarUma(T, E);
      agora = new Date(agora.getTime() + 60 * 60_000);
    }
    expect(enviar).toHaveBeenCalledTimes(5);
    expect((await caixa.listar(T, E))[0]!.estado).toBe("incerto");
  });
  it("repete falha transitória somente dentro da janela idempotente e preserva a mensagem", async () => {
    const repo = new RegistrosMemoria();
    let agora = new Date("2026-10-26T14:00:00Z");
    const enviar = vi
      .fn()
      .mockRejectedValueOnce(new FalhaTransporteEmail("temporaria"))
      .mockResolvedValue({ id: "resend-ficticio" });
    const montar = vi.fn(preparar);
    const caixa = new CaixaSaida(repo, {
      preparar: montar,
      agora: () => agora,
      transporte: {
        nome: "resend",
        identidade: "conta-teste",
        janelaIdempotenciaMs: 23 * 60 * 60_000,
        enviar,
        disponivel: () => true,
      },
    });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia, agora));
    await caixa.processarUma(T, E);
    expect((await caixa.listar(T, E))[0]!.estado).toBe("pendente");
    agora = new Date("2026-10-26T14:10:00Z");
    await caixa.processarUma(T, E);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(montar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]![1]).toEqual(enviar.mock.calls[1]![1]);
    expect((await caixa.listar(T, E))[0]!.estado).toBe("aceito");
  });
  it("não repete com janela expirada ou outra conta e não repete recusa definitiva", async () => {
    for (const modo of ["expirada", "conta", "definitiva"] as const) {
      const repo = new RegistrosMemoria();
      let agora = new Date("2026-10-26T14:00:00Z");
      const enviar = vi.fn(async () => {
        throw new FalhaTransporteEmail(modo === "definitiva" ? "definitiva" : "temporaria");
      });
      const transporte = {
        nome: "resend" as const,
        identidade: "conta-original",
        janelaIdempotenciaMs: 23 * 60 * 60_000,
        enviar,
        disponivel: () => true,
      };
      const caixa = new CaixaSaida(repo, { preparar, agora: () => agora, transporte });
      await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia, agora));
      await caixa.processarUma(T, E);
      agora = new Date(modo === "expirada" ? "2026-10-27T15:00:00Z" : "2026-10-26T14:10:00Z");
      if (modo === "conta") transporte.identidade = "outra-conta";
      await caixa.processarUma(T, E);
      expect(enviar).toHaveBeenCalledTimes(1);
      expect((await caixa.listar(T, E))[0]!.estado).toBe(
        modo === "expirada" ? "incerto" : modo === "conta" ? "bloqueado" : "falhou",
      );
    }
  });
  it("enfileira atomicamente e deduplica a mesma versão", async () => {
    const repo = new RegistrosMemoria();
    const caixa = new CaixaSaida(repo, { preparar });
    await expect(
      repo.transacao(T, async (tx) => {
        await enfileirarDocumento(tx, referencia);
        throw new Error("rollback");
      }),
    ).rejects.toThrow();
    expect(await caixa.listar(T, E)).toHaveLength(0);
    await Promise.all(Array.from({ length: 5 }, () => repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia))));
    expect(await caixa.listar(T, E)).toHaveLength(1);
  });
  it("reserva uma entrega para somente um trabalhador e registra aceitação", async () => {
    const repo = new RegistrosMemoria();
    const enviar = vi.fn(async () => ({ id: "smtp-ficticio" }));
    const caixa = new CaixaSaida(repo, { preparar, transporte: { enviar, disponivel: () => true } });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia));
    await Promise.all(Array.from({ length: 6 }, () => caixa.processarUma(T, E)));
    expect(enviar).toHaveBeenCalledTimes(1);
    expect((await caixa.listar(T, E))[0]).toMatchObject({
      estado: "aceito",
      provedorId: "smtp-ficticio",
      tentativas: 1,
    });
    expect(await caixa.listar("00000000-0000-4000-8000-000000000002", E)).toEqual([]);
    expect(await caixa.listar(T, "00000000-0000-4000-8000-000000000012")).toEqual([]);
  });
  it("mantém pendente sem transporte e não chama o preparador", async () => {
    const repo = new RegistrosMemoria();
    const montar = vi.fn(preparar);
    const caixa = new CaixaSaida(repo, { preparar: montar });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia));
    expect(await caixa.processarUma(T, E)).toBe(false);
    expect(montar).not.toHaveBeenCalled();
    expect((await caixa.listar(T, E))[0]!.estado).toBe("pendente");
  });
  it("timeout de envio vira incerto e exige motivo para reenvio", async () => {
    const repo = new RegistrosMemoria();
    const enviar = vi.fn(async () => {
      throw new Error("socket encerrado com contato privado");
    });
    const caixa = new CaixaSaida(repo, { preparar, transporte: { enviar, disponivel: () => true } });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia));
    await caixa.processarUma(T, E);
    await caixa.processarUma(T, E);
    const [entrega] = await caixa.listar(T, E);
    expect(entrega!.estado).toBe("incerto");
    expect(JSON.stringify(entrega)).not.toContain("contato privado");
    expect(enviar).toHaveBeenCalledTimes(1);
    await expect(caixa.reenviar(T, E, entrega!.id, "teste", "curto")).rejects.toThrow();
    await caixa.reenviar(T, E, entrega!.id, "teste", "Conferi que não houve recebimento.");
    expect(await caixa.listar(T, E)).toHaveLength(2);
  });
  it("reserva abandonada durante SMTP não dispara novamente após reinício", async () => {
    const repo = new RegistrosMemoria();
    let agora = new Date("2026-10-26T14:00:00Z");
    let terminar!: () => void;
    const enviar = vi.fn(
      () =>
        new Promise<{ id: string }>((resolve) => {
          terminar = () => resolve({ id: "smtp" });
        }),
    );
    const config = { preparar, transporte: { enviar, disponivel: () => true }, agora: () => agora };
    const caixa = new CaixaSaida(repo, config);
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia));
    const processamento = caixa.processarUma(T, E);
    await vi.waitFor(() => expect(enviar).toHaveBeenCalledTimes(1));
    agora = new Date("2026-10-26T14:10:00Z");
    await new CaixaSaida(repo, config).processarUma(T, E);
    expect((await caixa.listar(T, E))[0]!.estado).toBe("incerto");
    terminar();
    await processamento;
    expect(enviar).toHaveBeenCalledTimes(1);
  });
  it("documento cancelado antes do envio bloqueia a mensagem", async () => {
    const repo = new RegistrosMemoria();
    const enviar = vi.fn(async () => ({ id: "smtp" }));
    const caixa = new CaixaSaida(repo, {
      preparar,
      validar: async () => false,
      transporte: { enviar, disponivel: () => true },
    });
    await repo.transacao(T, (tx) => enfileirarDocumento(tx, referencia));
    await caixa.processarUma(T, E);
    expect(enviar).not.toHaveBeenCalled();
    expect((await caixa.listar(T, E))[0]!.estado).toBe("bloqueado");
  });
});
