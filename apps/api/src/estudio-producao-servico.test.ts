import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { siteGuimaraes } from "@plataforma/mod-imobiliaria";
import { expect, it, vi } from "vitest";
import { type Projeto, projetoSchema } from "./estudio-modelo.ts";
import { criarServicoProducaoGpu } from "./estudio-producao-servico.ts";

it("conclui filme privado e enfileira redes uma vez, preservando mudanças posteriores", async () => {
  const site = siteGuimaraes();
  site.marca.logoUrl = null;
  site.marca.logoClaroUrl = null;
  const registros = new RegistrosMemoria(),
    ativo = randomUUID();
  const p: Projeto = {
    ...projetoSchema.parse({
      titulo: "Projeto teste",
      objetivo: "projeto",
      duracao: 23,
      formato: "vertical",
      chamada: "Conheça",
      narracao: "",
      trilha: "original",
      ilustrativo: true,
      cenas: [{ id: randomUUID(), ativoId: ativo, legenda: "Fachada", movimento: "fixo" }],
    }),
    id: randomUUID(),
    empresaId: site.empresaId,
    autorId: randomUUID(),
    revisao: 1,
    atualizadoEm: new Date().toISOString(),
    ativos: [{ id: ativo, nome: "Frente.png", mime: "image/png", tipo: "imagem", tamanho: 20 }],
    comentarios: [],
    geracoes: [],
  };
  await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, p));
  let id = "";
  const gpu = {
    conferirCinema: vi.fn(async () => {}),
    iniciar: vi.fn(async (m: Record<string, unknown>) => {
      id = String(m.id);
      return { id, estado: "aguardando" as const };
    }),
    consultar: vi.fn(async () => ({ id, estado: "pronto" as const, legendas: "SRT sincronizado fictício" })),
    filme: vi.fn(async () => Buffer.from("filme-ficticio")),
  };
  p.ativos.push({
    id: randomUUID(),
    nome: "Arquivo não selecionado.png",
    mime: "image/png",
    tipo: "imagem",
    tamanho: 30,
  });
  const copiarGpu = vi.fn(async (_chave: string, _bytes: Buffer, _mime: string) => {});
  const salvar = vi.fn(async () => {}),
    enfileirar = vi.fn(async () => {});
  const s = criarServicoProducaoGpu({
    gpu,
    registros,
    arquivos: { salvar, ler: async () => Buffer.alloc(0) },
    arquivosGpu: { salvar: copiarGpu, ler: async () => Buffer.alloc(0) },
    raizSite: "",
    redes: { enfileirar } as never,
  });
  const iniciado = await s.iniciar(site.tenantId, site, p, true, true);
  expect(iniciado.producaoGpu?.estado).toBe("aguardando");
  expect(copiarGpu).toHaveBeenCalledTimes(1);
  expect(copiarGpu.mock.calls[0]?.[0]).toBe(`${site.tenantId}/${site.empresaId}/${p.id}/${ativo}`);
  await s.processar(site);
  await s.processar(site);
  const pronto = await registros.transacao(site.tenantId, (tx) =>
    tx.obter<Projeto>("imobiliaria.estudio.projeto", p.id, p.empresaId),
  );
  expect(pronto?.render?.estado).toBe("pronto");
  expect(pronto?.render?.legendas).toBe("SRT sincronizado fictício");
  expect(salvar).toHaveBeenCalledTimes(1);
  expect(enfileirar).toHaveBeenCalledTimes(1);
  expect(gpu.iniciar.mock.calls[0]![0]).toMatchObject({
    simularConstrucao: true,
    fontes: [{ chave: expect.stringContaining(p.id) }],
  });
  gpu.consultar.mockResolvedValueOnce({ id, estado: "pronto", legendas: "SRT atualizado sem nova inferência" });
  const revisto = await s.consultar(site.tenantId, site.empresaId, pronto!);
  expect(revisto.render?.legendas).toBe("SRT atualizado sem nova inferência");
  expect(salvar).toHaveBeenCalledTimes(1);
  expect(enfileirar).toHaveBeenCalledTimes(1);
  const outro = await s.iniciar(site.tenantId, site, pronto!, false, true);
  await registros.transacao(site.tenantId, async (tx) => {
    outro.revisao++;
    await tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, outro);
  });
  await s.processar(site);
  expect(enfileirar).toHaveBeenCalledTimes(1);
  expect(salvar).toHaveBeenCalledTimes(1);
});

it("Cinema respeita cenas repetidas na ordem e rejeita miniaturas antes de enviar para GPU", async () => {
  const { createCanvas } = await import("@napi-rs/canvas");
  for (const largura of [256, 1920]) {
    const site = siteGuimaraes();
    site.marca.logoUrl = null;
    site.marca.logoClaroUrl = null;
    const ativo = randomUUID(),
      registros = new RegistrosMemoria();
    const p: Projeto = {
      ...projetoSchema.parse({
        titulo: "Direção Cinema",
        objetivo: "projeto",
        duracao: 23,
        formato: "vertical",
        chamada: "Visite",
        narracao: "",
        trilha: "sem",
        ilustrativo: true,
        edicao: { padrao: "whatsapp", acabamento: "cinema" },
        cenas: ["Vista geral", "Detalhe", "Vista geral revisitada"].map((legenda) => ({
          id: randomUUID(),
          ativoId: ativo,
          legenda,
          movimento: "fixo",
          enquadramento: "inteiro",
          tratamento: "preservar",
        })),
      }),
      id: randomUUID(),
      empresaId: site.empresaId,
      autorId: randomUUID(),
      revisao: 1,
      atualizadoEm: new Date().toISOString(),
      ativos: [{ id: ativo, nome: "Referência.png", mime: "image/png", tamanho: 500, tipo: "imagem" }],
      comentarios: [],
      geracoes: [],
    };
    await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, p.empresaId, p));
    const iniciar = vi.fn(async (m: Record<string, unknown>) => ({ id: String(m.id), estado: "aguardando" as const }));
    const imagem = createCanvas(largura, Math.round((largura * 9) / 16)).toBuffer("image/png");
    const servico = criarServicoProducaoGpu({
      gpu: { iniciar, conferirCinema: async () => {} } as never,
      registros,
      arquivos: { ler: async () => imagem, salvar: async () => {} },
      raizSite: "",
    });
    if (largura === 256) {
      await expect(servico.iniciar(site.tenantId, site, p, false, false)).rejects.toThrow("mais resolução");
      expect(iniciar).not.toHaveBeenCalled();
    } else {
      await servico.iniciar(site.tenantId, site, p, false, false);
      const manifesto = iniciar.mock.calls[0]![0];
      expect(manifesto).toMatchObject({
        acabamento: "cinema",
        fontes: p.cenas.map((c) => ({ legenda: c.legenda, tratamento: "preservar", segundos: 190 / 30 })),
      });
    }
  }
});
