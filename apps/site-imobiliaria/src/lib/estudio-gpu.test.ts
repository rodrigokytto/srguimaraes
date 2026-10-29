import { randomUUID } from "node:crypto";
import type { Projeto } from "@plataforma/api/estudio";
import { expect, it } from "vitest";
import { produzirComGpu } from "./estudio-gpu";

function ambiente(incerto = false) {
  const origem = randomUUID(),
    cena = randomUUID();
  let p = {
    id: randomUUID(),
    revisao: 1,
    objetivo: "projeto",
    formato: "vertical",
    duracao: 23,
    cenas: [{ id: cena, ativoId: origem, prompt: "", legenda: "", movimento: "aproximar", enquadramento: "preencher" }],
    ativos: [{ id: origem, nome: "fachada.png", tipo: "imagem" }],
    geracoes: [],
  } as unknown as Projeto;
  if (incerto)
    p.geracoes.push({
      id: randomUUID(),
      cenaId: cena,
      provedor: "comfyui_archviz",
      ativoOrigemId: origem,
      estado: "incerto",
      prompt: "",
      em: "",
      usuarioId: "ator-ficticio",
    });
  const pedidos: string[] = [];
  async function chamar(path: string, method = "GET", corpo?: unknown): Promise<Projeto> {
    if (method === "PUT") p = { ...p, ...(corpo as Projeto), revisao: p.revisao + 1 };
    if (method === "POST" && path.endsWith("/geracoes")) {
      const d = corpo as { provedor: string; cenaId: string };
      pedidos.push(d.provedor);
      const c = p.cenas.find((c) => c.id === d.cenaId)!;
      p.geracoes.push({
        id: randomUUID(),
        cenaId: d.cenaId,
        ativoOrigemId: c.ativoId,
        provedor: d.provedor,
        estado: "queued",
        prompt: c.prompt,
        requestId: "pedido",
        em: "",
        usuarioId: "ator-ficticio",
      });
    } else if (method === "POST" && path.endsWith("/consultar")) {
      const g = p.geracoes.at(-1)!,
        id = randomUUID();
      g.estado = "completed";
      g.ativoResultadoId = id;
      p.ativos.push({
        id,
        nome: "resultado",
        mime: g.provedor === "comfyui_archviz" ? "image/png" : "video/mp4",
        tipo: g.provedor === "comfyui_archviz" ? "imagem" : "video",
        tamanho: 100,
      });
      p.revisao++;
    }
    return structuredClone(p);
  }
  return { p, pedidos, chamar };
}
it("trata, anima e substitui somente a cena pedida; retoma sem novo consumo", async () => {
  const a = ambiente();
  const p = await produzirComGpu(a.p, { chamar: a.chamar });
  expect(a.pedidos).toEqual(["comfyui_archviz", "comfyui_wan"]);
  expect(p.ativos.find((x) => x.id === p.cenas[0]!.ativoId)?.tipo).toBe("video");
  await produzirComGpu(p, { chamar: a.chamar });
  expect(a.pedidos).toHaveLength(2);
});
it("não repete pedido incerto e mantém páginas de plantas como documento", async () => {
  const a = ambiente(true);
  await expect(produzirComGpu(a.p, { chamar: a.chamar })).rejects.toThrow(/incerto/);
  expect(a.pedidos).toEqual([]);
  const b = ambiente();
  b.p.ativos[0]!.nome = "planta.pdf · página 1";
  const p = await produzirComGpu(b.p, { chamar: async () => b.p });
  expect(b.pedidos).toEqual([]);
  expect(p.cenas[0]!.ativoId).toBe(b.p.cenas[0]!.ativoId);
});

it("reutiliza o tratamento da mesma perspectiva em cortes diferentes", async () => {
  const a = ambiente();
  a.p.cenas.push({ ...a.p.cenas[0]!, id: randomUUID() });
  await produzirComGpu(a.p, { chamar: a.chamar });
  expect(a.pedidos).toEqual(["comfyui_archviz", "comfyui_wan", "comfyui_wan"]);
});
