import type { ServicoAssinaturas } from "@plataforma/mod-documentos";
import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import { registrarAssinaturaPublica } from "./assinatura-rotas.ts";

it("limita a conferência pública antes de ler outro PDF, compartilhando a cota entre GET e POST", async () => {
  const app = Fastify();
  const lerCorpo = vi.fn(),
    verificar = vi.fn(async () => ({ integra: true }));
  app.addHook("preParsing", async () => {
    lerCorpo();
  });
  registrarAssinaturaPublica(app, {
    servico: () => ({ verificar }) as unknown as ServicoAssinaturas,
    resolverSite: async () => ({ tenantId: "tenant-teste" }),
  });
  try {
    const url = "/verificar-assinatura/api/TESTE-0000-0001",
      remoteAddress = "192.0.2.31";
    for (let i = 0; i < 60; i++) expect((await app.inject({ url, remoteAddress })).statusCode).toBe(200);
    lerCorpo.mockClear();
    const r = await app.inject({ method: "POST", url, remoteAddress, payload: { conteudoBase64: "JVBERi0=" } });
    expect(r.statusCode).toBe(429);
    expect(lerCorpo).not.toHaveBeenCalled();
    expect(verificar).toHaveBeenCalledTimes(60);
    expect(r.headers["cache-control"]).toBe("no-store");
  } finally {
    await app.close();
  }
});

for (const acao of ["pdf", "recusar"] as const) {
  it(`limita ${acao} por ação e tenant sem executar o serviço bloqueado, liberando após a janela`, async () => {
    const app = Fastify();
    let agora = 1_800_000_000_000;
    const relogio = vi.spyOn(Date, "now").mockImplementation(() => agora);
    const pdfPublico = vi.fn(async () => ({ bytes: new Uint8Array([37, 80, 68, 70]), nomeArquivo: "teste.pdf" }));
    const recusar = vi.fn(async () => ({ estado: "recusado" }));
    registrarAssinaturaPublica(app, {
      servico: () => ({ pdfPublico, recusar }) as unknown as ServicoAssinaturas,
      resolverSite: async (host) => ({ tenantId: host === "outro.test" ? "outro" : "teste" }),
    });
    const token = "a".repeat(43),
      limite = acao === "pdf" ? 60 : 20;
    const requisicao = (host = "exemplo.test", sufixo = acao) =>
      app.inject({
        method: sufixo === "pdf" ? "GET" : "POST",
        url: `/assinar/api/${token}/${sufixo}`,
        headers: { host },
        remoteAddress: acao === "pdf" ? "192.0.2.51" : "192.0.2.52",
        ...(sufixo === "recusar" ? { payload: { motivo: "Não desejo assinar o teste." } } : {}),
      });
    try {
      for (let i = 0; i < limite; i++) expect((await requisicao()).statusCode).toBe(200);
      const servico = acao === "pdf" ? pdfPublico : recusar;
      const bloqueada = await requisicao();
      expect(bloqueada.statusCode).toBe(429);
      expect(bloqueada.headers["cache-control"]).toBe("no-store");
      expect(Number(bloqueada.headers["retry-after"])).toBeGreaterThan(0);
      expect(servico).toHaveBeenCalledTimes(limite);
      expect((await requisicao("outro.test")).statusCode).toBe(200);
      expect((await requisicao("exemplo.test", acao === "pdf" ? "recusar" : "pdf")).statusCode).toBe(200);
      agora += 15 * 60_000 + 1;
      expect((await requisicao()).statusCode).toBe(200);
    } finally {
      relogio.mockRestore();
      await app.close();
    }
  });
}
