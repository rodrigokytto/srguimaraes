import { RegistrosMemoria } from "@plataforma/db";
import { expect, it, vi } from "vitest";
import { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
function montar() {
  const repo = new RegistrosMemoria();
  let em = Date.parse("2026-10-24T22:00:00Z");
  const http = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(
      JSON.stringify({
        access_token: "token-ficticio",
        refresh_token: "renovacao-ficticia",
        expires_in: 21600,
        user_id: 123456,
        scope: "read offline_access",
      }),
      { status: 200 },
    ),
  );
  const validarAtor = vi.fn().mockResolvedValue(true);
  const s = criarOAuthMercadoLivre({
    repo,
    segredo: "segredo-ficticio-com-mais-de-32-caracteres",
    validarAtor,
    clientId: "12345",
    clientSecret: "segredo-app-ficticio",
    empresa: async (t) => ({ id: t === T ? E : t }),
    agora: () => em,
    requisitar: http,
  });
  return {
    s,
    repo,
    http,
    validarAtor,
    avancar: () => {
      em += 22000_000;
    },
  };
}
it("sem configuração não gera autorização nem chama fornecedor", async () => {
  const s = criarOAuthMercadoLivre({ repo: new RegistrosMemoria(), empresa: async () => ({ id: E }) });
  expect((await s.estado(T)).configurado).toBe(false);
  await expect(s.iniciar(T, "equipe")).rejects.toThrow();
});
it("PKCE, cookie, uso único, empresa e tokens cifrados sem exposição no status", async () => {
  const { s, repo, http } = montar();
  const inicio = await s.iniciar(T, "equipe");
  const url = new URL(inicio.url);
  const state = url.searchParams.get("state")!;
  expect(url.origin).toBe("https://auth.mercadolivre.com.br");
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  await expect(s.concluir(state, "codigo", "cookie-errado")).rejects.toThrow();
  expect(http).not.toHaveBeenCalled();
  await s.concluir(state, "codigo", inicio.cookie);
  await expect(s.concluir(state, "codigo", inicio.cookie)).rejects.toThrow();
  expect(http).toHaveBeenCalledTimes(1);
  const status = await s.estado(T);
  expect(status.conectado).toBe(true);
  expect(JSON.stringify(status)).not.toContain("token-ficticio");
  expect((await s.estado("00000000-0000-4000-8000-000000000002")).conectado).toBe(false);
  const dados = await repo.transacao(T, (tx) => tx.listar("ml_oauth_conexao", E));
  expect(JSON.stringify(dados)).not.toContain("token-ficticio");
  expect(await s.credencial(T)).toBe("token-ficticio");
});
it("estado adulterado, expirado ou substituído por novo início é rejeitado", async () => {
  const { s, http, avancar } = montar();
  const a = await s.iniciar(T, "equipe");
  const state = new URL(a.url).searchParams.get("state")!;
  await expect(s.concluir(`${state}x`, "codigo", a.cookie)).rejects.toThrow();
  await s.iniciar(T, "equipe");
  await expect(s.concluir(state, "codigo", a.cookie)).rejects.toThrow();
  const b = await s.iniciar(T, "equipe");
  avancar();
  await expect(s.concluir(new URL(b.url).searchParams.get("state")!, "codigo", b.cookie)).rejects.toThrow();
  expect(http).not.toHaveBeenCalled();
});
it("refresh é serializado, rotaciona credenciais e rejeita reuso após revogação", async () => {
  const { s, http, avancar } = montar();
  const a = await s.iniciar(T, "equipe");
  await s.concluir(new URL(a.url).searchParams.get("state")!, "codigo", a.cookie);
  avancar();
  http.mockImplementation(async () => {
    await new Promise((r) => setTimeout(r, 30));
    return new Response(
      JSON.stringify({
        access_token: "token-novo",
        refresh_token: "refresh-novo",
        expires_in: 21600,
        user_id: 123456,
        scope: "read",
      }),
    );
  });
  const r = await Promise.allSettled([s.credencial(T), s.credencial(T)]);
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(http).toHaveBeenCalledTimes(2);
  expect(await s.credencial(T)).toBe("token-novo");
  avancar();
  http.mockResolvedValue(
    new Response(JSON.stringify({ error: "invalid_grant", secret: "nunca-expor" }), { status: 400 }),
  );
  await expect(s.credencial(T)).rejects.toThrow(/Reconecte/);
  expect((await s.estado(T)).reconectar).toBe(true);
  await expect(s.credencial(T)).rejects.toThrow(/Reconecte/);
  expect(http).toHaveBeenCalledTimes(3);
});

it("revogação do administrador antes do retorno não conecta a conta", async () => {
  const { s, http, validarAtor } = montar();
  const a = await s.iniciar(T, "equipe");
  validarAtor.mockResolvedValue(false);
  await expect(s.concluir(new URL(a.url).searchParams.get("state")!, "codigo", a.cookie)).rejects.toThrow(/revogada/);
  expect(http).not.toHaveBeenCalled();
});

it("desconexão local invalida tokens e autorizações em andamento sem chamar o fornecedor", async () => {
  const { s, http } = montar();
  const a = await s.iniciar(T, "equipe");
  await s.concluir(new URL(a.url).searchParams.get("state")!, "codigo", a.cookie);
  const b = await s.iniciar(T, "equipe");
  await s.desconectar(T, "equipe");
  await expect(s.credencial(T)).rejects.toThrow(/Reconecte/);
  await expect(s.concluir(new URL(b.url).searchParams.get("state")!, "codigo", b.cookie)).rejects.toThrow();
  expect(http).toHaveBeenCalledTimes(1);
  expect((await s.estado(T)).conectado).toBe(false);
});

it("distingue expiração e cookie ausente sem consultar o fornecedor", async () => {
  const { s, http, avancar } = montar();
  const a = await s.iniciar(T, "equipe");
  const state = new URL(a.url).searchParams.get("state")!;
  await expect(s.concluir(state, "codigo", "")).rejects.toMatchObject({ motivo: "navegador" });
  avancar();
  await expect(s.concluir(state, "codigo", a.cookie)).rejects.toMatchObject({ motivo: "expirada" });
  expect(http).not.toHaveBeenCalled();
});

it("classifica recusa do aplicativo sem expor resposta do provedor", async () => {
  const { s, http } = montar();
  const a = await s.iniciar(T, "equipe");
  http.mockResolvedValue(
    new Response(JSON.stringify({ error: "invalid_client", message: "segredo-do-provedor" }), { status: 401 }),
  );
  await expect(s.concluir(new URL(a.url).searchParams.get("state")!, "codigo", a.cookie)).rejects.toMatchObject({
    motivo: "aplicacao",
  });
  expect((await s.estado(T)).conectado).toBe(false);
});

it("separa falha de rede de resposta incompatível sem persistir uma conexão", async () => {
  for (const caso of ["rede", "resposta"] as const) {
    const { s, http } = montar();
    const a = await s.iniciar(T, "equipe");
    if (caso === "rede") http.mockRejectedValue(Error("corpo-ou-endereco-sensivel"));
    else http.mockResolvedValue(new Response("nao-e-json-sensivel"));
    await expect(s.concluir(new URL(a.url).searchParams.get("state")!, "codigo", a.cookie)).rejects.toMatchObject({
      motivo: caso,
    });
    expect((await s.estado(T)).conectado).toBe(false);
  }
});
