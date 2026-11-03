import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import type { Projeto } from "./estudio-modelo.ts";
import { criarRedesEstudio } from "./estudio-redes.ts";
import { criarProvedoresSociais } from "./estudio-redes-provedores.ts";

const tenant = randomUUID(),
  empresa = randomUUID(),
  app = { id: "123456", segredo: "segredo-do-app-ficticio", versao: "v25.0" };
async function montar(falhar = false) {
  let tempo = Date.now();
  const chamadas: { url: string; body: string }[] = [];
  const buscar = vi.fn(async (u: string | URL | Request, i?: RequestInit) => {
    const url = String(u),
      body = String(i?.body ?? "");
    chamadas.push({ url, body });
    if (url.includes("/oauth/access_token"))
      return Response.json({ access_token: "token-usuario-ficticio", expires_in: 5184000 });
    if (url.includes("/me/accounts"))
      return Response.json({
        data: [
          {
            id: "123456",
            name: "Página de teste",
            access_token: "token-pagina-ficticio",
            tasks: ["CREATE_CONTENT"],
            instagram_business_account: { id: "654321" },
          },
        ],
      });
    if (url.includes("/654321?")) return Response.json({ id: "654321", username: "conta_ficticia" });
    if (url.endsWith("/654321/media")) {
      if (falhar) throw Error("Falha de conexão fictícia");
      return Response.json({ id: "111111" });
    }
    if (url.includes("/111111?")) return Response.json({ status_code: "FINISHED" });
    if (url.endsWith("/654321/media_publish")) return Response.json({ id: "222222" });
    if (url.includes("/222222?")) return Response.json({ permalink: "https://www.instagram.com/reel/ficticio/" });
    throw Error("Chamada inesperada em teste: " + url);
  }) as typeof fetch;
  const repo = new RegistrosMemoria(),
    arquivos = { salvar: vi.fn(), ler: async () => Buffer.from("video-privado-ficticio") };
  const s = criarRedesEstudio({
    repo,
    arquivos,
    segredo: "segredo-painel-ficticio-para-teste",
    origem: "https://site-ficticio.example",
    buscar,
    agora: () => tempo,
  });
  await s.salvarAplicativo(tenant, empresa, "meta", app, "ator-ficticio");
  const conexao = await s.conectar(tenant, empresa, "meta", "ator-ficticio");
  const state = new URL(conexao.url).searchParams.get("state")!;
  await s.retorno("meta", "codigo-ficticio", state);
  const v = await s.visao(tenant, empresa),
    ig = v.contas.find((a) => a.rede === "instagram")!;
  await s.salvarRegras(tenant, empresa, { ...v.regras, contas: [ig.id] }, "ator-ficticio");
  const p = {
    id: randomUUID(),
    titulo: "Projeto de teste",
    chamada: "Conheça o projeto",
    formato: "vertical",
    duracao: 47,
    render: { id: randomUUID(), arquivo: randomUUID(), estado: "pronto", tamanho: 50 * 1024 * 1024 },
  } as Projeto;
  return {
    s,
    p,
    repo,
    buscar,
    chamadas,
    state,
    avancar: () => {
      tempo += 31000;
    },
  };
}
describe("publicação social — autorização, fila e isolamento", () => {
  it("guarda credenciais cifradas, recusa replay e isola a empresa", async () => {
    const { s, state } = await montar();
    const v = await s.visao(tenant, empresa);
    expect(JSON.stringify(v)).not.toContain("token-pagina-ficticio");
    expect(JSON.stringify(v)).not.toContain(app.segredo);
    await expect(s.retorno("meta", "codigo-ficticio", state)).rejects.toThrow();
    await expect(s.retorno("meta", "codigo-ficticio", state + "a")).rejects.toThrow();
    expect((await s.visao(randomUUID(), empresa)).contas).toEqual([]);
    await expect(s.salvarRegras(tenant, randomUUID(), v.regras, "outro-ator")).rejects.toThrow();
  });
  it("publica uma única vez por projeto e usa somente URL temporária do filme", async () => {
    const { s, p, chamadas, avancar } = await montar();
    await s.enfileirar(tenant, empresa, p);
    await s.enfileirar(tenant, empresa, p);
    expect((await s.visao(tenant, empresa)).publicacoes).toHaveLength(1);
    await s.processar(tenant, empresa);
    avancar();
    await s.processar(tenant, empresa);
    const j = (await s.visao(tenant, empresa)).publicacoes[0]!;
    expect(j.estado).toBe("publicado");
    expect(j.url).toBe("https://www.instagram.com/reel/ficticio/");
    expect(chamadas.filter((c) => c.url.endsWith("/media_publish"))).toHaveLength(1);
    const criacao = chamadas.find((c) => c.url.endsWith("/654321/media"))!;
    const url = new URL(new URLSearchParams(criacao.body).get("video_url")!);
    expect(url.origin).toBe("https://site-ficticio.example");
    const m = await s.midia(url.searchParams.get("autorizacao")!);
    expect(m.tamanho).toBe(50 * 1024 * 1024);
    const visao = await s.visao(tenant, empresa);
    await s.desconectar(tenant, empresa, visao.contas.find((a) => a.rede === "instagram")!.id);
    await expect(s.midia(url.searchParams.get("autorizacao")!)).rejects.toThrow();
    await s.enfileirar(tenant, empresa, { ...p, render: { ...p.render!, id: randomUUID() } });
    expect((await s.visao(tenant, empresa)).publicacoes).toHaveLength(1);
  });
  it("não repete uma operação externa cujo resultado ficou incerto", async () => {
    const { s, p, chamadas, avancar } = await montar(true);
    await s.enfileirar(tenant, empresa, p);
    await s.processar(tenant, empresa);
    avancar();
    await s.processar(tenant, empresa);
    expect((await s.visao(tenant, empresa)).publicacoes[0]?.estado).toBe("incerto");
    expect(chamadas.filter((c) => c.url.endsWith("/654321/media"))).toHaveLength(1);
  });
  it("TikTok exige consentimento, privacidade permitida e aplicativo auditado para público", async () => {
    const buscar = vi.fn(async (u: string | URL | Request) => {
      const url = String(u);
      if (url.includes("creator_info"))
        return Response.json({
          data: {
            creator_nickname: "criador_ficticio",
            privacy_level_options: ["SELF_ONLY", "PUBLIC_TO_EVERYONE"],
            comment_disabled: true,
            duet_disabled: true,
            stitch_disabled: true,
            max_video_post_duration_sec: 60,
          },
          error: { code: "ok" },
        });
      return Response.json({ data: { publish_id: "id-ficticio" }, error: { code: "ok" } });
    }) as typeof fetch;
    const p = criarProvedoresSociais(buscar),
      conta = {
        rede: "tiktok" as const,
        externo: "conta-ficticia",
        nome: "Teste",
        token: "token-ficticio",
        expiraEm: Date.now() + 60000,
      },
      entrada = {
        fase: "novo",
        urlMidia: "https://site-ficticio.example/video",
        legenda: "Projeto de teste",
        duracao: 47,
      };
    await expect(p.etapa({ ...app, auditado: false, dominioVerificado: true }, conta, entrada)).rejects.toThrow(
      /privacidade/,
    );
    const op = {
      privacidade: "PUBLIC_TO_EVERYONE",
      comentarios: false,
      dueto: false,
      costura: false,
      marcaPropria: true,
      parceria: false,
      conteudoIA: false,
      aceitouMusica: true,
    };
    await expect(
      p.etapa({ ...app, auditado: false, dominioVerificado: true }, conta, { ...entrada, tiktok: op }),
    ).rejects.toThrow(/auditoria/);
    expect(
      (await p.etapa({ ...app, auditado: true, dominioVerificado: true }, conta, { ...entrada, tiktok: op })).externo,
    ).toBe("id-ficticio");
  });
});

it("mesma conta externa pode ser autorizada por duas empresas sem substituir a conexão anterior", async () => {
  const { s } = await montar();
  const antes = await s.visao(tenant, empresa);
  const outraEmpresa = randomUUID();
  await s.salvarAplicativo(tenant, outraEmpresa, "meta", app, "ator-ficticio");
  const conexao = await s.conectar(tenant, outraEmpresa, "meta", "ator-ficticio");
  await s.retorno("meta", "codigo-ficticio", new URL(conexao.url).searchParams.get("state")!);
  const a = await s.visao(tenant, empresa);
  const b = await s.visao(tenant, outraEmpresa);
  expect(a.contas.map((c) => c.id)).toEqual(antes.contas.map((c) => c.id));
  expect(b.contas).toHaveLength(antes.contas.length);
  expect(a.contas.every((c) => !b.contas.some((outra) => outra.id === c.id))).toBe(true);
});
it("reautorização preserva identificador legado e regras da empresa que já o possui", async () => {
  const { repo, buscar } = await montar();
  const legado = createHash("sha256").update("instagram:654321").digest("hex");
  const antigo = new RegistrosMemoria();
  await repo.transacao(tenant, async (tx) => {
    const cfg = await tx.obter<{ regras: Record<string, unknown>; apps: unknown }>(
      "imobiliaria.estudio.rede.config",
      empresa,
      empresa,
    );
    const conta = (
      await tx.listar<{ id: string; rede: string; [chave: string]: unknown }>("imobiliaria.estudio.rede.conta", empresa)
    ).find((c) => c.rede === "instagram")!;
    await antigo.transacao(tenant, async (destino) => {
      await destino.salvar("imobiliaria.estudio.rede.config", empresa, empresa, {
        ...cfg,
        regras: { ...cfg!.regras, contas: [legado] },
      });
      await destino.salvar("imobiliaria.estudio.rede.conta", legado, empresa, { ...conta, id: legado });
    });
  });
  const s = criarRedesEstudio({
    repo: antigo,
    buscar,
    segredo: "segredo-painel-ficticio-para-teste",
    origem: "https://site-ficticio.example",
  });
  const c = await s.conectar(tenant, empresa, "meta", "ator-ficticio");
  await s.retorno("meta", "codigo-ficticio", new URL(c.url).searchParams.get("state")!);
  const v = await s.visao(tenant, empresa);
  expect(v.contas.filter((c) => c.rede === "instagram").map((c) => c.id)).toEqual([legado]);
  expect(v.regras.contas).toEqual([legado]);
});
