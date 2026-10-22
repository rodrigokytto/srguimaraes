import { createServer, type Server } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AntivirusClamd } from "./adaptadores.ts";

/** clamd falso: lê o INSTREAM e responde FOUND quando o conteúdo tem a marca de teste. */
describe("antivírus ClamAV (protocolo INSTREAM)", () => {
  let servidor: Server;
  let porta = 0;
  const recebidos: number[] = [];
  beforeAll(async () => {
    servidor = createServer((s) => {
      let buffer = Buffer.alloc(0);
      s.on("data", (d) => {
        buffer = Buffer.concat([buffer, d]);
        const cabecalho = "zINSTREAM\0".length;
        if (buffer.length < cabecalho + 4) return;
        let pos = cabecalho;
        const partes: Buffer[] = [];
        while (pos + 4 <= buffer.length) {
          const n = buffer.readUInt32BE(pos);
          if (n === 0) {
            const corpo = Buffer.concat(partes);
            recebidos.push(corpo.length);
            s.end(corpo.includes("MARCA-DE-TESTE") ? "stream: Teste.Assinatura FOUND\0" : "stream: OK\0");
            return;
          }
          if (pos + 4 + n > buffer.length) return;
          partes.push(buffer.subarray(pos + 4, pos + 4 + n));
          pos += 4 + n;
        }
      });
    });
    await new Promise<void>((r) => servidor.listen(0, "127.0.0.1", () => r()));
    porta = (servidor.address() as { port: number }).port;
  });
  afterAll(() => new Promise<void>((r) => servidor.close(() => r())));

  it("limpo, infectado (com assinatura) e erro de conexão", async () => {
    const av = new AntivirusClamd("127.0.0.1", porta, 5000);
    const grande = new Uint8Array(150_000).fill(65);
    expect(await av.verificar(grande)).toEqual({ situacao: "limpo", motor: "clamav" });
    expect(recebidos[0]).toBe(150_000);
    expect(await av.verificar(new TextEncoder().encode("%PDF- MARCA-DE-TESTE"))).toEqual({
      situacao: "infectado",
      motor: "clamav",
      assinatura: "Teste.Assinatura",
    });
    expect((await new AntivirusClamd("127.0.0.1", 1, 2000).verificar(grande)).situacao).toBe("erro");
  });
});
