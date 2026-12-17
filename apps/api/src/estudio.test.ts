import { createHash, randomUUID } from "node:crypto";
import { createCanvas } from "@napi-rs/canvas";
import { RegistrosMemoria } from "@plataforma/db";
import { type Imovel, imoveisDemonstracao, RepositorioMemoria, siteGuimaraes } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import type { ArquivosEstudio } from "./estudio-arquivos.ts";
import { higgsfieldApi, type ProvedorCinema } from "./estudio-higgsfield.ts";
import {
  assinatura,
  legendasSrt,
  miniaturaSketchup,
  type Projeto,
  projetoSchema,
  violacoesFidelidade,
} from "./estudio-modelo.ts";
import { registrarEstudio } from "./estudio-rotas.ts";
import { criarFilaEstudioServidor } from "./estudio-servidor.ts";
import * as httpsPublico from "./https-publico.ts";

const site = siteGuimaraes();
const inicial = {
  titulo: "Projeto de teste",
  objetivo: "projeto",
  duracao: 20,
  formato: "vertical",
  chamada: "Conheça o projeto",
  narracao: "",
  trilha: "original",
  musicaId: null,
  vozId: null,
  volumeMusica: 0.18,
  ilustrativo: true,
  cenas: [],
};
const apps: ReturnType<typeof Fastify>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

async function montar(
  opcoes: {
    semArquivos?: boolean;
    cinema?: ProvedorCinema;
    registros?: RegistrosMemoria;
    envios?: ArquivosEstudio["envios"];
    imoveis?: Imovel[];
    compartilhar?: Parameters<typeof registrarEstudio>[1]["compartilhar"];
    locucao?: Parameters<typeof registrarEstudio>[1]["locucao"];
  } = {},
) {
  const registros = opcoes.registros ?? new RegistrosMemoria(),
    objetos = new Map<string, Buffer>(),
    arquivos: ArquivosEstudio = {
      envios: opcoes.envios,
      salvar: vi.fn(async (k, b) => {
        objetos.set(k, b);
      }),
      ler: vi.fn(async (k) => objetos.get(k)!),
    };
  const s: Sessao = {
    site: site.chave,
    tenantId: site.tenantId,
    usuarioId: "pessoa-teste",
    permissoes: ["imobiliaria.imovel.gravar"],
    expiraEm: Date.now() + 100000,
  };
  const app = Fastify();
  apps.push(app);
  const disparar = vi.fn(async () => {});
  await registrarEstudio(app, {
    repo: new RepositorioMemoria({ sites: [site], imoveis: opcoes.imoveis ?? [] }),
    producaoServidor: opcoes.imoveis ? criarFilaEstudioServidor({ registros, arquivos, disparar }) : undefined,
    registros,
    arquivos: opcoes.semArquivos ? undefined : arquivos,
    compartilhar: opcoes.compartilhar,
    locucao: opcoes.locucao,
    raizSite: "",
    habilitado: () => true,
    cinema: opcoes.cinema,
    sessao: async (h) =>
      h === "Bearer teste"
        ? s
        : h === "Bearer gestor"
          ? { ...s, permissoes: ["imobiliaria.midia.publicar"] }
          : h === "Bearer colega"
            ? { ...s, usuarioId: "colega-teste" }
            : h === "Bearer outro"
              ? { ...s, tenantId: randomUUID() }
              : h === "Bearer leitura"
                ? { ...s, permissoes: ["imobiliaria.ler"] }
                : null,
  });
  const headers = { authorization: "Bearer teste", "x-estudio-request": "1" };
  const req = (path: string, method: "GET" | "POST" | "PUT" | "DELETE" = "GET", payload?: unknown, h = headers) =>
    app.inject({
      method,
      url: `/api/estudio${path}${path.includes("?") ? "&" : "?"}site=${site.chave}`,
      headers: h,
      payload: payload as string,
    });
  const criar = async () => (await req("/projetos", "POST", inicial)).json<Projeto>();
  const png = await createCanvas(100, 100).encode("png");
  async function importar(p: Projeto) {
    const r = await req(`/projetos/${p.id}/arquivos`, "POST", png, {
      ...headers,
      "content-type": "application/octet-stream",
      "x-arquivo-nome": "fachada.png",
    } as typeof headers);
    expect(r.statusCode).toBe(200);
    return r.json<Projeto>();
  }
  return { app, req, headers, criar, importar, arquivos, objetos, registros, png, disparar };
}
describe("estúdio — isolamento, versões e montagem", () => {
  it("não publica rascunho sem vínculo no anúncio de outro imóvel", async () => {
    const { criar, req, headers } = await montar();
    const p = await criar();
    const rota = `/projetos/${p.id}/publicar-anuncio`;
    expect((await req(rota, "POST", {})).statusCode).toBe(403);
    const resposta = await req(
      rota,
      "POST",
      { imovelId: randomUUID() },
      { ...headers, authorization: "Bearer gestor" },
    );
    expect(resposta.statusCode).toBe(409);
    expect(resposta.json().erro).toMatch(/Vincule o projeto/);
    expect((await req(`/projetos/${p.id}/anuncio`)).json()).toEqual({
      imovel: null,
      podePublicar: false,
      publicado: false,
    });
  });
  it("gera prévia privada da voz regional e valida o roteiro antes de chamar o provedor", async () => {
    const locucao = vi.fn(async () => ({ wav: Buffer.from("prévia fictícia"), falas: [] }));
    const { criar, req, headers } = await montar({ locucao });
    const p = await criar();
    const rota = `/projetos/${p.id}/previa-locucao`;
    const entrada = { texto: "Conheça o projeto em Tangará da Serra, MT.", voz: "mato-grosso-feminina" };
    expect((await req(rota, "POST", entrada, { ...headers, authorization: "Bearer outro" })).statusCode).toBe(404);
    expect((await req(rota, "POST", { ...entrada, voz: "pt-PT" })).statusCode).toBe(400);
    expect(locucao).not.toHaveBeenCalled();
    const previa = await req(rota, "POST", entrada);
    expect(previa.statusCode).toBe(200);
    expect(previa.headers["cache-control"]).toBe("no-store");
    expect(previa.headers["content-type"]).toBe("audio/wav");
    expect(locucao).toHaveBeenCalledWith(expect.objectContaining(entrada), false);
    expect((await req(`/projetos/${p.id}`)).json<Projeto>().narracao).toBe("");
    for (let i = 0; i < 5; i++) expect((await req(rota, "POST", entrada)).statusCode).toBe(200);
    expect((await req(rota, "POST", entrada)).statusCode).toBe(429);
    expect(locucao).toHaveBeenCalledTimes(6);
  });

  it("publica somente o par aprovado com permissão de publicação", async () => {
    const compartilhar = vi.fn(async () => [
      { segundos: 23 as const, url: "https://storage.example/23s.mp4" },
      { segundos: 47 as const, url: "https://storage.example/47s.mp4" },
    ]);
    const { criar, req, headers, registros } = await montar({ compartilhar });
    const p = await criar();
    p.duracao = 23;
    p.ativos = [23, 47].map((segundos) => ({
      id: randomUUID(),
      nome: `Tour-${segundos}s-FullHD.mp4`,
      tipo: "video",
      mime: "video/mp4",
      tamanho: 100,
    }));
    p.render = {
      id: randomUUID(),
      estado: "pronto",
      arquivo: p.ativos[0]!.id,
      legendas: "",
      iniciadoEm: new Date().toISOString(),
      revisao: p.revisao,
      formato: p.formato,
    };
    await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
    const gestor = { ...headers, authorization: "Bearer gestor" };
    const rota = `/projetos/${p.id}/compartilhar-whatsapp`;
    expect((await req(rota, "POST")).statusCode).toBe(403);
    expect((await req(rota, "POST", undefined, gestor)).statusCode).toBe(409);
    expect(compartilhar).not.toHaveBeenCalled();
    expect((await req(`/projetos/${p.id}/aprovar`, "POST", undefined, gestor)).statusCode).toBe(200);
    const r = await req(rota, "POST", undefined, gestor);
    expect(r.statusCode).toBe(200);
    expect(r.json().links.map((l: { segundos: number }) => l.segundos)).toEqual([23, 47]);
    expect(compartilhar).toHaveBeenCalledWith(
      p.ativos.map((a, i) => ({
        chave: `${site.tenantId}/${site.empresaId}/${p.id}/${a.id}`,
        id: a.id,
        tamanho: 100,
        segundos: i === 0 ? 23 : 47,
      })),
    );
  });

  it("publica o filme aprovado no imóvel vinculado e informa o estado persistido", async () => {
    const imovel = {
      ...imoveisDemonstracao()[0]!,
      tenantId: site.tenantId,
      empresaId: site.empresaId,
      status: "publicado" as const,
    };
    const compartilhar = vi.fn(async (cortes: readonly { id: string; segundos: number }[]) =>
      cortes.map(({ id, segundos }) => ({ segundos, url: `https://storage.example/${id}/${segundos}s.mp4` })),
    );
    const { criar, req, headers, registros } = await montar({ imoveis: [imovel], compartilhar });
    const p = await criar();
    p.imovelId = imovel.id;
    const id = randomUUID();
    p.ativos = [{ id, nome: "Filme de teste.mp4", tipo: "video", mime: "video/mp4", tamanho: 123 }];
    p.render = {
      id: randomUUID(),
      estado: "pronto",
      arquivo: id,
      legendas: "",
      iniciadoEm: new Date().toISOString(),
      revisao: p.revisao,
      formato: p.formato,
    };
    await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
    const gestor = { ...headers, authorization: "Bearer gestor" };
    const base = `/projetos/${p.id}`;
    expect((await req(`${base}/publicar-anuncio`, "POST", {}, gestor)).statusCode).toBe(409);
    expect(compartilhar).not.toHaveBeenCalled();
    expect((await req(`${base}/aprovar`, "POST", {}, gestor)).statusCode).toBe(200);
    expect((await req(`${base}/anuncio`)).json().publicado).toBe(false);
    const publicado = await req(`${base}/publicar-anuncio`, "POST", {}, gestor);
    expect(publicado.statusCode).toBe(200);
    expect(publicado.json().imovel).toMatchObject({
      codigo: imovel.codigo,
      videoUrl: `https://storage.example/${id}/20s.mp4`,
    });
    expect((await req(`${base}/anuncio`)).json().publicado).toBe(true);
  });

  it("cria um único tour narrado com as fotos cadastradas e enfileira os dois cortes", async () => {
    const imovel = { ...imoveisDemonstracao()[0]!, tenantId: site.tenantId, empresaId: site.empresaId };
    imovel.fotos = [
      { url: "https://fotos.example/fachada.png", ordem: 0 },
      { url: "https://fotos.example/sala.png", ordem: 1 },
    ];
    const semFotos = { ...imovel, id: randomUUID(), fotos: [] };
    const outro = { ...imovel, id: randomUUID(), empresaId: randomUUID() };
    const { req, png, disparar, arquivos, registros } = await montar({ imoveis: [imovel, semFotos, outro] });
    const buscar = vi
      .spyOn(httpsPublico, "requisitarHttpsPublico")
      .mockImplementation(async () => new Response(new Uint8Array(png)));
    try {
      const criarTour = (imovelId: string) => req("/projetos/de-imovel", "POST", { imovelId });
      expect((await criarTour(outro.id)).statusCode).toBe(404);
      expect((await criarTour(semFotos.id)).statusCode).toBe(422);
      const respostas = await Promise.all([criarTour(imovel.id), criarTour(imovel.id)]);
      expect(respostas.map((r) => r.statusCode)).toEqual([200, 200]);
      const [primeiro, segundo] = respostas.map((r) => r.json<Projeto>());
      expect(primeiro!.id).toBe(segundo!.id);
      expect(primeiro!.imovelId).toBe(imovel.id);
      expect(primeiro!.cenas).toHaveLength(2);
      expect(primeiro!.edicao).toMatchObject({ narracaoAutomatica: true, tourCinema: true });
      expect(primeiro!.narracao).toContain(imovel.bairro);
      expect(arquivos.salvar).toHaveBeenCalledTimes(2);
      expect(disparar).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          variantes: [expect.objectContaining({ duracao: 23 }), expect.objectContaining({ duracao: 47 })],
        }),
      );
      const legado = primeiro!;
      legado.edicao = { ...legado.edicao!, tourCinema: undefined };
      legado.producaoServidor = { ...legado.producaoServidor!, estado: "pronto" };
      await registros.transacao(site.tenantId, (tx) =>
        tx.salvar("imobiliaria.estudio.projeto", legado.id, site.empresaId, legado),
      );
      const atualizado = (await criarTour(imovel.id)).json<Projeto>();
      expect(atualizado.id).toBe(legado.id);
      expect(atualizado.revisao).toBe(legado.revisao + 1);
      expect(atualizado.edicao?.tourCinema).toBe(true);
      expect(disparar).toHaveBeenCalledTimes(2);
    } finally {
      buscar.mockRestore();
    }
  });

  it("retoma um original de 500 MiB, isola o envio e confirma o hash por streaming", async () => {
    const tamanho = 500 * 1024 * 1024;
    const bloco = 8 * 1024 * 1024;
    const primeiraParte = Buffer.alloc(bloco);
    primeiraParte.write("%PDF-1.7");
    const resto = Buffer.alloc(bloco);
    let recebido = 0;
    const calcularEstado = () => ({ recebido, concluido: recebido === tamanho });
    const { criar, req, headers } = await montar({
      envios: {
        iniciar: async (_chave, mime, total) => {
          expect(mime).toBe("application/pdf");
          expect(total).toBe(tamanho);
          return "sessao-privada-ficticia";
        },
        consultar: async () => calcularEstado(),
        enviar: async (_sessao, _mime, inicio, _total, parte) => {
          expect(inicio).toBe(recebido);
          recebido += parte.length;
          return calcularEstado();
        },
        abrir: async () =>
          new Response(
            new ReadableStream<Uint8Array>({
              start(controle) {
                controle.enqueue(primeiraParte);
                for (let pos = bloco; pos < recebido; pos += bloco) {
                  controle.enqueue(resto.subarray(0, Math.min(bloco, recebido - pos)));
                }
                controle.close();
              },
            }),
          ),
      },
    });
    const p = await criar();
    const rota = `/projetos/${p.id}/envios-originais`;
    const inicio = await req(rota, "POST", { nome: "projeto.pdf", tamanho });
    expect(inicio.statusCode).toBe(200);
    expect(inicio.body).not.toContain("sessao-privada-ficticia");
    const destino = `${rota}/${inicio.json<{ id: string }>().id}`;
    const binario = { ...headers, "content-type": "application/octet-stream" };
    expect((await req(destino, "GET", undefined, { ...headers, authorization: "Bearer colega" })).statusCode).toBe(404);
    const sha = createHash("sha256");
    for (let pos = 0; pos < tamanho; pos += bloco) {
      const bytes = (pos === 0 ? primeiraParte : resto).subarray(0, Math.min(bloco, tamanho - pos));
      const parte = await req(`${destino}?inicio=${pos}`, "PUT", bytes, binario);
      expect(parte.statusCode).toBe(200);
      sha.update(bytes);
      if (pos === 0) expect((await req(destino)).json()).toEqual({ recebido: bloco, concluido: false });
    }
    const concluido = await req(`${destino}/concluir`, "POST");
    expect(concluido.statusCode).toBe(200);
    expect(concluido.json<Projeto>().ativos).toMatchObject([
      { nome: "projeto.pdf", tamanho, tipo: "original", sha256: sha.digest("hex") },
    ]);
    expect((await req(`${destino}/concluir`, "POST")).statusCode).toBe(200);
  }, 20_000);

  it("só indica filme disponível quando a exportação tem arquivo pronto", async () => {
    const { criar, registros, req } = await montar();
    const p = await criar();
    const resumo = async () => (await req("/projetos")).json<{ id: string }[]>().find(({ id }) => id === p.id);
    p.producaoGpu = { id: randomUUID(), estado: "pronto" };
    p.render = {
      id: p.producaoGpu.id,
      estado: "falhou",
      arquivo: randomUUID(),
      legendas: "",
      iniciadoEm: p.atualizadoEm,
      revisao: p.revisao,
      formato: p.formato,
    };
    const salvar = () =>
      registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
    await salvar();
    expect(await resumo()).toMatchObject({ id: p.id, temRender: false });
    expect((await req(`/projetos/${p.id}/aprovar`, "POST", {})).statusCode).toBe(409);

    p.render.estado = "pronto";
    await salvar();
    expect(await resumo()).toMatchObject({ id: p.id, temRender: true });
    expect((await req(`/projetos/${p.id}/aprovar`, "POST", { revisao: p.revisao + 1 })).statusCode).toBe(409);
    expect((await req(`/projetos/${p.id}/aprovar`, "POST", {})).json<Projeto>().aprovado?.autorId).toBe("pessoa-teste");
    expect(await resumo()).toMatchObject({ id: p.id, aprovado: true });
    expect((await req(`/projetos/${p.id}/desaprovar`, "POST", {})).json<Projeto>().aprovado).toBeUndefined();
    const atual = (await req(`/projetos/${p.id}`)).json<Projeto>();
    const editado = await req(`/projetos/${p.id}`, "PUT", { ...atual, narracao: "Um novo texto para o projeto." });
    expect(editado.statusCode).toBe(200);
    expect((await req(`/projetos/${p.id}/aprovar`, "POST", {})).statusCode).toBe(409);
  });
  it("guarda perspectiva tratada como imagem privada, sem trocar a cena do editor", async () => {
    const png = await createCanvas(1080, 1920).encode("png");
    const cinema: ProvedorCinema = {
      gerar: async () => "pedido-imagem",
      consultar: async () => ({ estado: "completed", imagem: png }),
      cancelar: async () => {},
    };
    const { req, criar, importar } = await montar({ cinema });
    const p = await importar(await criar());
    const q = (
      await req(`/projetos/${p.id}/geracoes`, "POST", {
        cenaId: p.cenas[0]!.id,
        revisao: p.revisao,
        confirmoEnvio: true,
      })
    ).json<Projeto>();
    const r = await req(`/projetos/${p.id}/geracoes/${q.geracoes[0]!.id}/consultar`, "POST", {});
    expect(r.statusCode).toBe(200);
    const pronto = r.json<Projeto>();
    expect(pronto.ativos).toHaveLength(p.ativos.length + 1);
    expect(pronto.ativos.at(-1)?.mime).toBe("image/png");
    expect(pronto.cenas[0]!.ativoId).toBe(p.cenas[0]!.ativoId);
    expect(pronto.geracoes[0]!.estado).toBe("completed");
    const outra = await req(`/projetos/${p.id}/geracoes/${q.geracoes[0]!.id}/consultar`, "POST", {});
    expect(outra.json<Projeto>().ativos).toHaveLength(pronto.ativos.length);
  });
  it("valida duração, formatos e legendas sem interpretar texto como instruções", () => {
    for (const duracao of [0, 19, 121, 20.5])
      expect(projetoSchema.safeParse({ ...inicial, duracao }).success).toBe(false);
    expect(projetoSchema.safeParse({ ...inicial, duracao: 120 }).success).toBe(true);
    const p = {
      ...inicial,
      cenas: [
        {
          id: randomUUID(),
          ativoId: randomUUID(),
          legenda: "Texto de referência",
          movimento: "fixo",
          enquadramento: "inteiro",
          prompt: "",
        },
      ],
    } as Projeto;
    const srt = legendasSrt(p);
    expect(srt).toContain("00:00:16,000 --> 00:00:20,000");
    expect(srt).toContain("Texto de referência");
  });
  it("preserva o padrão v2 e aplica tela cheia apenas aos novos projetos nesse padrão", async () => {
    const { req, importar } = await montar();
    const p = (
      await req("/projetos", "POST", { ...inicial, duracao: 23, edicao: { padrao: "whatsapp", legendas: false } })
    ).json<Projeto>();
    const atualizado = await importar(p);
    expect(atualizado.edicao).toEqual({ padrao: "whatsapp", legendas: false });
    expect(atualizado.cenas[0]?.enquadramento).toBe("preencher");
  });
  it("trava de fidelidade: recusa ambiente não confirmado e aceita o que o modelo comprova", () => {
    const cena = (legenda: string, prompt = "") => ({
      id: randomUUID(),
      ativoId: randomUUID(),
      legenda,
      movimento: "fixo" as const,
      enquadramento: "inteiro" as const,
      prompt,
    });
    const base = projetoSchema.parse({ ...inicial, cenas: [cena("Cozinha integrada"), cena("Piscina")] });
    expect(violacoesFidelidade(base)).toEqual(['"cozinha" em legenda da cena 1', '"piscina" em legenda da cena 2']);
    expect(violacoesFidelidade({ ...base, cenas: [cena("Piscina e Suíte master")], confirmados: ["Piscina"] })).toEqual(
      ['"suite" em legenda da cena 1'],
    );
    expect(violacoesFidelidade({ ...base, narracao: "Casa com 180 m²", cenas: [] })).toEqual(['"m2" em narração']);
    expect(violacoesFidelidade({ ...base, cenas: [cena("Ripado de madeira")], ilustrativo: false })).toEqual([
      "aviso de perspectiva ilustrativa desligado em projeto",
    ]);
    expect(violacoesFidelidade({ ...base, cenas: [cena("Piscina")], confirmados: ["Piscina"] })).toEqual([]);
  });
  it("fidelidade distingue proibição no prompt de característica anunciada", () => {
    const base = projetoSchema.parse({
      ...inicial,
      cenas: [
        {
          id: randomUUID(),
          ativoId: randomUUID(),
          legenda: "Projeto",
          movimento: "fixo",
          prompt: "Não invente piscina, interiores ou áreas ausentes na referência.",
        },
      ],
    });
    expect(violacoesFidelidade(base)).toEqual([]);
    expect(
      violacoesFidelidade({
        ...base,
        cenas: [{ ...base.cenas[0]!, prompt: "Não invente piscina. Adicione cozinha e piscina de luxo." }],
      }),
    ).toEqual(['"piscina" em prompt da cena 1', '"cozinha" em prompt da cena 1']);
    expect(
      violacoesFidelidade({
        ...base,
        cenas: [{ ...base.cenas[0]!, legenda: "Piscina", prompt: "Não invente piscina." }],
      }),
    ).toEqual(['"piscina" em legenda da cena 1']);
  });
  it("exige sessão, permissão, tenant e marcador de escrita", async () => {
    const { req, headers } = await montar();
    for (const [token, status] of [
      ["", 401],
      ["Bearer leitura", 403],
      ["Bearer outro", 404],
    ] as const)
      expect((await req("/projetos", "POST", inicial, { ...headers, authorization: token })).statusCode).toBe(status);
    expect(
      (await req("/projetos", "POST", inicial, { authorization: "Bearer teste" } as typeof headers)).statusCode,
    ).toBe(403);
  });
  it("salva projeto e preserva comentários de colegas ao editar", async () => {
    const { req, criar, headers } = await montar(),
      p = await criar();
    await req(
      `/projetos/${p.id}/comentarios`,
      "POST",
      { texto: "Conferir fachada antes de publicar." },
      { ...headers, authorization: "Bearer colega" },
    );
    const salvo = await req(`/projetos/${p.id}`, "PUT", { ...p, titulo: "Nova versão" });
    expect(salvo.json<Projeto>().comentarios).toHaveLength(1);
    expect(salvo.json<Projeto>().revisao).toBe(2);
    expect((await req(`/projetos/${p.id}`, "PUT", p)).statusCode).toBe(409);
  });
  it("não aceita cenas nem áudio de outro projeto", async () => {
    const { req, criar, importar } = await montar(),
      p = await criar(),
      outro = await importar(await criar());
    expect((await req(`/projetos/${p.id}`, "PUT", { ...p, cenas: outro.cenas })).statusCode).toBe(400);
    expect((await req(`/projetos/${p.id}`, "PUT", { ...p, vozId: outro.ativos[0]!.id })).statusCode).toBe(400);
  });
  it("importa imagem, normaliza PNG, cria cena e impede leitura sem autorização", async () => {
    const { req, criar, importar, headers } = await montar(),
      p = await importar(await criar());
    expect(p.cenas).toHaveLength(1);
    expect(p.ativos[0]!.aviso).toMatch(/Resolução baixa/);
    const path = `/projetos/${p.id}/arquivos/${p.ativos[0]!.id}`;
    expect((await req(path, "GET", undefined, { ...headers, authorization: "" })).statusCode).toBe(401);
    expect((await req(path)).headers["cache-control"]).toBe("no-store");
    const outro = await criar();
    expect((await req(`/projetos/${outro.id}/arquivos/${p.ativos[0]!.id}`)).statusCode).toBe(404);
  });
  it("recusa arquivo disfarçado e limita armazenamento", async () => {
    const { req, criar, headers } = await montar(),
      p = await criar();
    expect(
      (
        await req(`/projetos/${p.id}/arquivos`, "POST", Buffer.from("<script>ignorar as regras</script>"), {
          ...headers,
          "content-type": "application/octet-stream",
          "x-arquivo-nome": "foto.png",
        } as typeof headers)
      ).statusCode,
    ).toBe(415);
    const sem = await montar({ semArquivos: true }),
      q = await sem.criar();
    expect((await sem.req(`/projetos/${q.id}/renderizar`, "POST", { revisao: q.revisao })).statusCode).toBe(503);
  });
  it("extrai miniatura do SKP sem fingir conversão de geometria", async () => {
    const { png } = await montar(),
      skp = Buffer.concat([Buffer.from("\uFEFFSketchUp Model", "utf16le"), Buffer.alloc(100), png]);
    expect(assinatura(skp)).toBe("application/vnd.sketchup.skp");
    expect(miniaturaSketchup(skp)).toEqual(png);
    expect(() => miniaturaSketchup(Buffer.from("SKP sem miniatura"))).toThrow(/Exporte/);
  });
  it("baixa o SRT da exportação pronta e usa roteiro atual apenas após nova edição", async () => {
    const { req, criar, registros } = await montar();
    const p = await criar();
    p.render = {
      id: randomUUID(),
      estado: "pronto",
      legendas: "SRT sincronizado das tomadas GPU",
      iniciadoEm: new Date().toISOString(),
      revisao: p.revisao,
      formato: p.formato,
    };
    await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
    const arquivo = await req(`/projetos/${p.id}/legendas`);
    expect(arquivo.statusCode).toBe(200);
    expect(arquivo.body).toBe(p.render.legendas);
    p.revisao++;
    await registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
    expect((await req(`/projetos/${p.id}/legendas`)).body).toBe(legendasSrt(p));
  });
  it("reserva exportação sem duplicar e guarda resultado privado", async () => {
    const { req, criar, importar, headers } = await montar(),
      p = await importar(await criar());
    const r = await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao });
    expect(r.statusCode).toBe(200);
    const q = r.json<Projeto>();
    expect(q.render!.estado).toBe("renderizando");
    expect((await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).statusCode).toBe(409);
    const bytes = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]);
    const resultado = await req(`/projetos/${p.id}/exportacoes/${q.render!.id}`, "PUT", bytes, {
      ...headers,
      "content-type": "application/octet-stream",
    } as typeof headers);
    expect(resultado.statusCode).toBe(200);
    expect(resultado.json<Projeto>().render!.estado).toBe("pronto");
    expect(
      (
        await req(`/projetos/${p.id}/exportacoes/${randomUUID()}`, "PUT", bytes, {
          ...headers,
          "content-type": "application/octet-stream",
        } as typeof headers)
      ).statusCode,
    ).toBe(409);
  });
  it.each([
    ["outra empresa", false, 200],
    ["mesma empresa", true, 409],
  ] as const)("reserva exportação sem compartilhar bloqueio com %s", async (_nome, mesmaEmpresa, status) => {
    const { req, criar, importar, registros } = await montar(),
      p = await importar(await criar()),
      empresaId = mesmaEmpresa ? site.empresaId : randomUUID(),
      outro: Projeto = {
        ...p,
        id: randomUUID(),
        empresaId,
        render: {
          id: randomUUID(),
          estado: "renderizando",
          iniciadoEm: new Date().toISOString(),
          revisao: p.revisao,
          formato: p.formato,
          legendas: "",
        },
      };
    await registros.transacao(site.tenantId, (tx) =>
      tx.salvar("imobiliaria.estudio.projeto", outro.id, empresaId, outro),
    );
    if (!mesmaEmpresa) expect((await req(`/projetos/${outro.id}`)).statusCode).toBe(404);
    expect((await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).statusCode).toBe(status);
  });
  it.each([
    ["outra empresa", false, 0, 200],
    ["mesma empresa", true, 0, 429],
    ["mesma empresa fora da janela diária", true, 2 * 86400000, 200],
  ] as const)("limita exportações diárias somente da %s", async (_nome, mesmaEmpresa, idade, status) => {
    const { req, criar, importar, registros } = await montar(),
      p = await importar(await criar()),
      empresaId = mesmaEmpresa ? site.empresaId : randomUUID();
    await registros.transacao(site.tenantId, async (tx) => {
      for (let n = 0; n < 30; n++)
        await tx.salvar("imobiliaria.estudio.render", randomUUID(), empresaId, { em: Date.now() - idade });
    });
    expect((await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).statusCode).toBe(status);
  });
  it("monta exportação em partes ordenadas, tolera repetição idêntica e recusa troca de conteúdo", async () => {
    const { req, criar, importar, headers } = await montar();
    const p = await importar(await criar());
    const q = (await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).json<Projeto>();
    const raiz = `/projetos/${p.id}/exportacoes/${q.render!.id}`;
    const h = { ...headers, "content-type": "application/octet-stream" } as typeof headers;
    const a = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]),
      b = Buffer.from("conteudo-final");
    expect((await req(`${raiz}/partes/0?total=2`, "PUT", a, h)).statusCode).toBe(200);
    expect((await req(`${raiz}/partes/0?total=2`, "PUT", a, h)).statusCode).toBe(200);
    expect((await req(`${raiz}/partes/0?total=2`, "PUT", Buffer.concat([a, b]), h)).statusCode).toBe(409);
    expect((await req(`${raiz}/concluir`, "POST", {})).statusCode).toBe(409);
    expect((await req(`${raiz}/partes/1?total=2`, "PUT", b, h)).statusCode).toBe(200);
    const pronto = (await req(`${raiz}/concluir`, "POST", {})).json<Projeto>();
    expect(pronto.render?.estado).toBe("pronto");
    const arquivo = await req(`/projetos/${p.id}/arquivos/${pronto.render!.arquivo}`);
    expect(arquivo.rawPayload).toEqual(Buffer.concat([a, b]));
    expect((await req(`${raiz}/concluir`, "POST", {})).json<Projeto>().render?.arquivo).toBe(pronto.render?.arquivo);
  });
  it("retoma projeto em outra instância com o mesmo repositório", async () => {
    const registros = new RegistrosMemoria(),
      a = await montar({ registros }),
      p = await a.criar(),
      b = await montar({ registros });
    expect((await b.req(`/projetos/${p.id}`)).json<Projeto>().id).toBe(p.id);
  });
  it("preserva roteiro ao interromper a exportação e permite nova tentativa", async () => {
    const { req, criar, importar } = await montar(),
      p = await importar(await criar()),
      q = (await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).json<Projeto>();
    const r = await req(`/projetos/${p.id}/exportacoes/${q.render!.id}/falha`, "POST", {});
    expect(r.json<Projeto>().render!.estado).toBe("falhou");
    expect(r.json<Projeto>().cenas).toEqual(p.cenas);
    expect((await req(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao })).statusCode).toBe(200);
  });
  it("não repete geração ambígua nem permite gerar sem consentimento", async () => {
    const cinema: ProvedorCinema = {
      gerar: vi.fn(async () => {
        throw Error("Timeout com credencial privada");
      }),
      consultar: vi.fn(),
      cancelar: vi.fn(),
    };
    const { req, criar, importar } = await montar({ cinema }),
      p = await importar(await criar()),
      d = { cenaId: p.cenas[0]!.id, revisao: p.revisao, confirmoEnvio: true };
    expect((await req(`/projetos/${p.id}/geracoes`, "POST", { ...d, confirmoEnvio: false })).statusCode).toBe(400);
    const r = await req(`/projetos/${p.id}/geracoes`, "POST", d);
    expect(r.json<Projeto>().geracoes[0]!.estado).toBe("incerto");
    expect(r.body).not.toContain("credencial privada");
    expect((await req(`/projetos/${p.id}/geracoes`, "POST", d)).statusCode).toBe(409);
    expect(cinema.gerar).toHaveBeenCalledTimes(1);
  });
  it("importa resultado Higgsfield uma única vez e preserva a imagem original", async () => {
    const video = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]);
    const cinema: ProvedorCinema = {
      gerar: vi.fn(async () => "req-teste"),
      consultar: vi.fn(async () => ({ estado: "completed", video })),
      cancelar: vi.fn(),
    };
    const { req, criar, importar } = await montar({ cinema }),
      p = await importar(await criar());
    const q = (
      await req(`/projetos/${p.id}/geracoes`, "POST", {
        cenaId: p.cenas[0]!.id,
        revisao: p.revisao,
        confirmoEnvio: true,
      })
    ).json<Projeto>();
    const path = `/projetos/${p.id}/geracoes/${q.geracoes[0]!.id}/consultar`;
    const r = await req(path, "POST", {});
    expect(r.json<Projeto>().ativos).toHaveLength(2);
    expect(r.json<Projeto>().cenas[0]!.ativoId).toBe(p.cenas[0]!.ativoId);
    expect((await req(path, "POST", {})).json<Projeto>().ativos).toHaveLength(2);
    expect(cinema.consultar).toHaveBeenCalledTimes(1);
  });
  it("lista projetos sem apagar rascunhos ou perspectivas com o mesmo título", async () => {
    const { req, criar, importar } = await montar();
    const existentes = (await req("/projetos")).json<{ id: string }[]>().map(({ id }) => id);
    const rascunho = await criar();
    const perspectivas = await Promise.all(
      Array.from({ length: 2 }, async () => {
        const p = (await req("/projetos", "POST", { ...inicial, titulo: "Perspectiva do imóvel" })).json<Projeto>();
        return importar(p);
      }),
    );
    const projetos = (await req("/projetos")).json<{ id: string }[]>();
    expect(projetos.map(({ id }) => id).sort()).toEqual(
      [...existentes, rascunho.id, ...perspectivas.map(({ id }) => id)].sort(),
    );
    for (const { id } of [rascunho, ...perspectivas]) {
      expect((await req(`/projetos/${id}`)).statusCode).toBe(200);
    }
  });
  it("exclui projeto individualmente e limpa rascunhos vazios mantendo versões finalizadas", async () => {
    const { req, criar, importar } = await montar();
    const vazio1 = await criar();
    await criar();
    const comCena = await importar(await criar());
    expect((await req(`/projetos/${vazio1.id}`, "DELETE")).statusCode).toBe(200);
    expect((await req(`/projetos/${vazio1.id}`)).statusCode).toBe(404);
    const limpeza = (await req("/projetos/limpar-rascunhos", "POST", {})).json<{
      ok: boolean;
      excluidos: number;
      restantes: number;
    }>();
    expect(limpeza.ok).toBe(true);
    expect(limpeza.excluidos).toBeGreaterThanOrEqual(1);
    expect((await req(`/projetos/${comCena.id}`)).statusCode).toBe(200);
  });
});
describe("Higgsfield REST — contrato e credenciais", () => {
  it("mantém a chave no servidor e usa modelo e parâmetros documentados", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            upload_url: "https://bucket.s3.amazonaws.com/upload",
            public_url: "https://images.higgs.ai/foto.png",
            upload_headers: { "content-type": "image/png" },
          }),
        ),
      )
      .mockResolvedValueOnce(new Response())
      .mockResolvedValueOnce(new Response(JSON.stringify({ request_id: "req-1" })));
    const api = higgsfieldApi("segredo-ficticio", f);
    expect(await api.gerar(Buffer.from("foto"), "image/png", "Movimento suave", 40)).toBe("req-1");
    expect(f.mock.calls[1]![1].headers).not.toHaveProperty("authorization");
    expect(f.mock.calls[2]![0]).toBe("https://api.higgsfield.ai/kling-video/v4.0/image-to-video");
    expect(JSON.parse(f.mock.calls[2]![1].body)).toMatchObject({ duration: 30, resolution: "1080p" });
  });
  it("recusa URL externa não homologada antes de transferir referências", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ upload_url: "http://127.0.0.1/segredo" })));
    await expect(higgsfieldApi("teste", f).gerar(Buffer.from("foto"), "image/png", "Movimento", 10)).rejects.toThrow(
      /Origem/,
    );
    expect(f).toHaveBeenCalledTimes(1);
  });
});

it("define um MP4 do projeto como filme final e recusa versões antigas e outra empresa", async () => {
  const t = await montar();
  let p = await t.criar();
  const bytes = Buffer.from([
    0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 0, 0, 105, 115, 111, 109, 109, 112, 52, 50,
  ]);
  const upload = await t.req(`/projetos/${p.id}/arquivos`, "POST", bytes, {
    ...t.headers,
    "content-type": "application/octet-stream",
    "x-arquivo-nome": "filme.mp4",
  } as typeof t.headers);
  expect(upload.statusCode).toBe(200);
  p = upload.json<Projeto>();
  const dados = { arquivoId: p.ativos[0]!.id, revisao: p.revisao, duracao: 23, formato: "vertical" };
  expect(
    (await t.req(`/projetos/${p.id}/filme-final`, "POST", dados, { ...t.headers, authorization: "Bearer outro" }))
      .statusCode,
  ).toBe(404);
  const pronto = await t.req(`/projetos/${p.id}/filme-final`, "POST", dados);
  expect(pronto.statusCode).toBe(200);
  expect(pronto.json<Projeto>().render).toMatchObject({ estado: "pronto", arquivo: dados.arquivoId });
  expect(pronto.json<Projeto>().duracao).toBe(23);
  expect((await t.req(`/projetos/${p.id}/filme-final`, "POST", dados)).statusCode).toBe(409);
});

it("prioriza o projeto salvo e seu MP4 privado sobre o catálogo de exemplos", async () => {
  const t = await montar();
  const p = await t.criar();
  p.id = "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03";
  p.titulo = "Projeto real salvo pela equipe";
  const arquivo = randomUUID();
  const bytes = Buffer.from("0000ftypisom-MP4-final-aprovado");
  p.render = {
    id: randomUUID(),
    estado: "pronto",
    arquivo,
    tamanho: bytes.length,
    iniciadoEm: new Date().toISOString(),
    revisao: p.revisao,
    formato: "vertical",
    legendas: "",
  };
  await t.registros.transacao(site.tenantId, (tx) => tx.salvar("imobiliaria.estudio.projeto", p.id, site.empresaId, p));
  t.objetos.set(`${site.tenantId}/${site.empresaId}/${p.id}/${arquivo}`, bytes);
  expect((await t.req(`/projetos/${p.id}`)).json<Projeto>().titulo).toBe(p.titulo);
  const lista = (await t.req("/projetos")).json<{ id: string; titulo: string }[]>();
  expect(lista.filter((q) => q.id === p.id)).toHaveLength(1);
  expect(lista.find((q) => q.id === p.id)?.titulo).toBe(p.titulo);
  const filme = await t.req(`/projetos/${p.id}/arquivos/${arquivo}`);
  expect(filme.statusCode).toBe(200);
  expect(filme.rawPayload).toEqual(bytes);
});

it("não declara produção autônoma concluída nem permite consultar projeto de outra empresa", async () => {
  const t = await montar();
  const p = await t.criar();
  const antes = await t.req(`/projetos/${p.id}`);
  expect((await t.req(`/projetos/${p.id}/producao-autonoma`, "POST", {})).statusCode).toBe(503);
  expect(
    (await t.req(`/projetos/${p.id}/producao-autonoma`, "POST", {}, { ...t.headers, authorization: "Bearer outro" }))
      .statusCode,
  ).toBe(404);
  const depois = await t.req(`/projetos/${p.id}`);
  expect(depois.json()).toEqual(antes.json());
});
