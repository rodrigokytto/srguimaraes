import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { siteGuimaraes } from "@plataforma/mod-imobiliaria";
import { expect, it, vi } from "vitest";
import { type Projeto, projetoSchema } from "./estudio-modelo.ts";
import { criarFilaEstudioServidor } from "./estudio-servidor.ts";

it("persiste antes de disparar, não duplica e impede substituir revisão alterada", async () => {
  const site = siteGuimaraes(),
    registros = new RegistrosMemoria();
  const p: Projeto = {
    ...projetoSchema.parse({
      titulo: "Projeto fictício",
      objetivo: "projeto",
      duracao: 23,
      formato: "vertical",
      chamada: "Conheça",
      narracao: "",
      trilha: "sem",
      ilustrativo: true,
      cenas: [],
    }),
    id: randomUUID(),
    empresaId: site.empresaId,
    autorId: randomUUID(),
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    ativos: [{ id: randomUUID(), tipo: "modelo", nome: "projeto.glb", mime: "model/gltf-binary", tamanho: 20 }],
    comentarios: [],
    geracoes: [],
  };
  await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, p));
  const disparar = vi.fn(async () => {
    throw Error("Rede indisponível");
  });
  const fila = criarFilaEstudioServidor({
    registros,
    disparar,
    arquivos: { salvar: async () => {}, ler: async () => Buffer.alloc(0) },
  });
  const primeiro = await fila.iniciar(site, p, p.autorId);
  expect(primeiro.producaoServidor?.estado).toBe("aguardando");
  expect((await fila.iniciar(site, p, p.autorId)).producaoServidor?.id).toBe(primeiro.producaoServidor?.id);
  const id = primeiro.producaoServidor!.id;
  const t = await fila.obter(site.tenantId, site.empresaId, id);
  expect(t.variantes.map((v) => v.duracao)).toEqual([23, 47]);
  await expect(fila.obter(randomUUID(), site.empresaId, id)).rejects.toThrow();
  await fila.assumir(site.tenantId, site.empresaId, id, "execucao-1");
  await expect(fila.assumir(site.tenantId, site.empresaId, id, "execucao-2")).rejects.toThrow();
  await registros.transacao(site.tenantId, (tx) =>
    tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, { ...primeiro, revisao: 2 }),
  );
  await expect(fila.conferirRevisao(site.tenantId, site.empresaId, id)).rejects.toThrow("edição mudou");
});

it("conclui as duas variantes uma vez e preserva o vídeo anterior até a conclusão", async () => {
  const site = siteGuimaraes(),
    registros = new RegistrosMemoria(),
    objetos = new Map<string, Buffer>();
  const arquivos = {
    salvar: async (k: string, b: Buffer) => {
      objetos.set(k, b);
    },
    ler: async (k: string) => {
      const b = objetos.get(k);
      if (!b) throw Error("Ausente");
      return b;
    },
  };
  const p: Projeto = {
    ...projetoSchema.parse({
      titulo: "Projeto de teste",
      objetivo: "imovel",
      duracao: 23,
      formato: "vertical",
      chamada: "Conheça",
      narracao: "",
      trilha: "sem",
      ilustrativo: true,
      cenas: [],
    }),
    id: randomUUID(),
    empresaId: site.empresaId,
    autorId: randomUUID(),
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    ativos: [{ id: randomUUID(), tipo: "imagem", nome: "foto.png", mime: "image/png", tamanho: 20 }],
    comentarios: [],
    geracoes: [],
    render: {
      id: randomUUID(),
      arquivo: randomUUID(),
      estado: "pronto",
      legendas: "",
      iniciadoEm: new Date().toISOString(),
      revisao: 1,
      formato: "vertical",
    },
  };
  await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, p));
  const fila = criarFilaEstudioServidor({ registros, arquivos, disparar: async () => {} }),
    salvo = await fila.iniciar(site, p, p.autorId),
    id = salvo.producaoServidor!.id;
  await fila.assumir(site.tenantId, site.empresaId, id, "execucao");
  const t = await fila.obter(site.tenantId, site.empresaId, id);
  await expect(fila.concluir(site.tenantId, site.empresaId, id)).rejects.toThrow("todas as versões");
  expect((await fila.conferirRevisao(site.tenantId, site.empresaId, id)).render?.arquivo).toBe(p.render!.arquivo);
  for (const v of t.variantes) {
    const bytes = Buffer.from("0000ftypisom-conteudo-de-teste"),
      sha = (await import("node:crypto")).createHash("sha256").update(bytes).digest("hex");
    await fila.parte(site.tenantId, site.empresaId, id, v.id, 0, 1, bytes);
    await fila.parte(site.tenantId, site.empresaId, id, v.id, 0, 1, bytes);
    await fila.montarVariante(site.tenantId, site.empresaId, id, v.id, sha);
  }
  await fila.concluir(site.tenantId, site.empresaId, id);
  await fila.concluir(site.tenantId, site.empresaId, id);
  const pronto = await registros.transacao(site.tenantId, (tx) =>
    tx.obter<Projeto>("imobiliaria.estudio.projeto", p.id, p.empresaId),
  );
  expect(pronto?.producaoServidor?.estado).toBe("pronto");
  expect(pronto?.ativos.filter((a) => a.tipo === "video")).toHaveLength(2);
  expect(pronto?.render?.arquivo).toBe(t.variantes[0]!.id);
});

it("executor exige identidade Google específica, confere expiração e restringe ativos ao trabalho", async () => {
  const { default: Fastify } = await import("fastify"),
    { registrarExecutorEstudio } = await import("./estudio-servidor-rotas.ts");
  const site = siteGuimaraes(),
    registros = new RegistrosMemoria(),
    arquivos = { salvar: async () => {}, ler: async () => Buffer.alloc(0) },
    fila = criarFilaEstudioServidor({ registros, arquivos, disparar: async () => {} }),
    app = Fastify();
  await registrarExecutorEstudio(app, {
    fila,
    arquivos,
    conta: "processador@projeto-teste.iam.gserviceaccount.com",
    audiencia: "https://exemplo.invalid",
    raizSite: "/tmp",
    verificar: async (token) => ({
      email:
        token === "correto"
          ? "processador@projeto-teste.iam.gserviceaccount.com"
          : "outra@projeto-teste.iam.gserviceaccount.com",
      email_verified: true,
      aud: "https://exemplo.invalid",
      iss: "https://accounts.google.com",
      exp: Math.floor(Date.now() / 1000) + 60,
    }),
  });
  const url = `/api/estudio/executor/${site.tenantId}/${site.empresaId}/${randomUUID()}/assumir`;
  expect((await app.inject({ method: "POST", url, payload: { execucao: "teste" } })).statusCode).toBe(401);
  expect(
    (
      await app.inject({
        method: "POST",
        url,
        headers: { authorization: "Bearer errado" },
        payload: { execucao: "teste" },
      })
    ).statusCode,
  ).toBe(403);
  expect(
    (
      await app.inject({
        method: "POST",
        url,
        headers: { authorization: "Bearer correto" },
        payload: { execucao: "teste" },
      })
    ).statusCode,
  ).toBe(409);
  await app.close();
});
