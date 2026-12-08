import { randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import Fastify from "fastify";
import { expect, it } from "vitest";
import { registrarVideosVistoria } from "./vistoria-videos.ts";

it("vídeos de vistoria não mantêm transação durante storage e revalidam assinatura após upload", async () => {
  const memoria = new RegistrosMemoria();
  const tenant = randomUUID(),
    empresa = randomUUID(),
    id = randomUUID();
  let transacoes = 0;
  const portal: RepositorioRegistros = {
    modo: "memoria",
    transacao: (t, executar) =>
      memoria.transacao(t, async (tx) => {
        transacoes++;
        try {
          return await executar(tx);
        } finally {
          transacoes--;
        }
      }),
  };
  const conteudos = new Map<string, Buffer>();
  let assinarDuranteUpload = false;
  const vistoria = {
    id,
    status: "em_andamento",
    comodos: [{ nome: "Sala" }],
    assinaturas: [],
    atualizadoEm: "2026-12-08",
  };
  await memoria.transacao(tenant, (tx) => tx.salvar("vistoria", id, empresa, vistoria));
  const app = Fastify();
  registrarVideosVistoria(app, {
    portal,
    agora: () => new Date("2026-12-08T12:00:00Z"),
    acesso: async () => ({ tenant, empresa, autorId: "autor-teste", papel: "cliente" }),
    arquivos: {
      salvar: async (k, b) => {
        expect(transacoes).toBe(0);
        conteudos.set(k, b);
        if (assinarDuranteUpload)
          await memoria.transacao(tenant, (tx) =>
            tx.salvar("vistoria", id, empresa, { ...vistoria, assinaturas: [{ papel: "locatario" }] }),
          );
      },
      ler: async (k) => {
        expect(transacoes).toBe(0);
        return conteudos.get(k)!;
      },
      apagar: async (k) => {
        expect(transacoes).toBe(0);
        conteudos.delete(k);
      },
    },
  });
  try {
    const base = `/api/cliente/vistorias/${id}/videos`;
    const bytes = Buffer.from("0000ftypisom0000000000000");
    const post = (path: string, payload: Record<string, unknown>) =>
      app.inject({ method: "POST", url: base + path, payload });
    const dados = {
      modo: "completa",
      item: "geral",
      titulo: "Vídeo fictício",
      observacoes: "Verificação fictícia",
      mime: "video/mp4",
      tamanho: bytes.length,
      duracaoSegundos: 1,
    };
    const criado = (await post("", dados)).json().id;
    expect((await post(`/${criado}/partes/0`, { base64: bytes.toString("base64") })).statusCode).toBe(200);
    expect((await post(`/${criado}/concluir`, {})).statusCode).toBe(200);
    expect(conteudos.size).toBe(1); // só o vídeo final, sem o bloco temporário
    const outro = (await post("", dados)).json().id;
    assinarDuranteUpload = true;
    expect((await post(`/${outro}/partes/0`, { base64: bytes.toString("base64") })).statusCode).toBe(409);
    expect(conteudos.size).toBe(1); // o arquivo sem metadados confirmados também é removido
  } finally {
    await app.close();
  }
});
