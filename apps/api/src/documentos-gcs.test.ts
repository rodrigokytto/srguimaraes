import { describe, expect, it } from "vitest";
import { armazenamentoGcs } from "./documentos-gcs.ts";

const T = "00000000-0000-4000-8000-000000000001";
describe("armazenamento de documentos no Cloud Storage (fetch simulado)", () => {
  it("usa o token da conta de serviço, nunca sobrescreve e trata 404", async () => {
    const chamadas: { url: string; metodo: string; auth?: string }[] = [];
    const objetos = new Map<string, Uint8Array>();
    const buscar = (async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? "GET";
      const auth = (init?.headers as Record<string, string> | undefined)?.authorization;
      chamadas.push({ url, metodo, auth });
      if (url.includes("metadata.google.internal"))
        return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }));
      const nome = decodeURIComponent(/name=([^&]+)/.exec(url)?.[1] ?? /\/o\/([^?]+)/.exec(url)?.[1] ?? "");
      if (metodo === "POST") {
        if (objetos.has(nome)) return new Response("", { status: 412 });
        objetos.set(nome, new Uint8Array(await new Response(init?.body as BodyInit).arrayBuffer()));
        return new Response("{}");
      }
      if (metodo === "DELETE")
        return objetos.delete(nome) ? new Response(null, { status: 204 }) : new Response("", { status: 404 });
      const o = objetos.get(nome);
      return o ? new Response(o as Uint8Array<ArrayBuffer>) : new Response("", { status: 404 });
    }) as typeof fetch;
    const a = armazenamentoGcs("gs://bucket-privado/documentos", buscar);
    const chave = `${T}/abcdef12-3456`;
    await a.gravar(chave, new Uint8Array([37, 80, 68, 70]), "application/pdf");
    expect(objetos.has(`documentos/${chave}`)).toBe(true);
    await expect(a.gravar(chave, new Uint8Array([1]), "application/pdf")).rejects.toThrow("412");
    expect([...((await a.ler(chave)) ?? [])]).toEqual([37, 80, 68, 70]);
    await a.remover(chave);
    await a.remover(chave);
    expect(await a.ler(chave)).toBeNull();
    expect(chamadas.filter((c) => c.url.includes("metadata")).length).toBe(1);
    expect(chamadas.filter((c) => !c.url.includes("metadata")).every((c) => c.auth === "Bearer tok")).toBe(true);
    expect(chamadas.find((c) => c.metodo === "POST")?.url).toContain("ifGenerationMatch=0");
    await expect(a.ler("../../outro")).rejects.toThrow("inválida");
    expect(() => armazenamentoGcs("https://publico")).toThrow("inválido");
  });
  it("aceita somente os caminhos privados previstos para PDFs de assinatura", async () => {
    const requisicoes: string[] = [];
    const buscar = (async (url: string) => {
      requisicoes.push(url);
      if (url.includes("metadata.google.internal"))
        return new Response(JSON.stringify({ access_token: "teste", expires_in: 3600 }));
      return new Response(new Uint8Array([37, 80, 68, 70]));
    }) as typeof fetch;
    const a = armazenamentoGcs("gs://bucket-privado/documentos", buscar);
    const id = "00000000-0000-4000-8000-000000000002";
    const chaves = [
      `${T}/assinaturas/${id}/original.pdf`,
      `${T}/assinaturas/${id}/final-${id}.pdf`,
      `${T}/assinaturas/${id}/final.pdf`,
    ];
    for (const chave of chaves) {
      await a.gravar(chave, new Uint8Array([37, 80, 68, 70]), "application/pdf");
      expect(await a.ler(chave)).not.toBeNull();
      await a.remover(chave);
    }
    for (const chave of [
      `${T}/assinaturas/${id}/../outro.pdf`,
      `${T}/assinaturas/${id}/original.pdf/extra`,
      `${T}/assinaturas/${id}/segredo.txt`,
      `${T}/assinaturas/nao-uuid/original.pdf`,
      `${T}/assinaturas/${id}/final-%2e%2e.pdf`,
    ]) {
      const antes = requisicoes.length;
      await expect(a.gravar(chave, new Uint8Array([1]), "application/pdf")).rejects.toThrow("inválida");
      await expect(a.ler(chave)).rejects.toThrow("inválida");
      await expect(a.remover(chave)).rejects.toThrow("inválida");
      expect(requisicoes.length).toBe(antes);
    }
  });
});
