import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type AuthenticationResponseJSON,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type WebAuthnCredential,
} from "@simplewebauthn/server";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { ServicoUsuarios } from "./usuarios.ts";
import type { Usuario, UsuarioPublico } from "./usuarios-tipos.ts";

type Desafio = {
  valor: string;
  site: string;
  expira: number;
  usuario?: { id: string; versao: number };
};
type Chave = {
  id: string;
  site: string;
  usuarioId: string;
  versao: number;
  publica: string;
  contador: number;
  criadaEm: string;
  nome: string;
  transportes?: WebAuthnCredential["transports"];
};
const tipoChave = "passkey";
const tipoDesafio = "passkey_desafio";
const duracao = 5 * 60_000;
const tentativas = new Map<string, { expira: number; usos: number }>();
const respostaSchema = z
  .object({
    id: z.base64url().max(1500),
    rawId: z.base64url().max(1500),
    type: z.literal("public-key"),
    response: z.object({ clientDataJSON: z.base64url().max(6000) }).passthrough(),
    clientExtensionResults: z.object({}).passthrough(),
  })
  .passthrough();

export function registrarPasskeys(
  app: FastifyInstance,
  deps: {
    origem?: string;
    repo: RepositorioRegistros;
    usuarios: ServicoUsuarios;
    sessao: (auth: string | undefined) => Promise<Sessao | null>;
    resolverSite: (site: string) => Promise<{ tenantId: string; chave: string } | null | undefined>;
    emitir: (tenantId: string, site: string, usuario: UsuarioPublico) => { token: string; expiraEm: number };
  },
) {
  const base = "/painel/passkeys";
  const origem = deps.origem ? new URL(deps.origem) : null;
  if (
    origem &&
    (origem.href !== `${origem.origin}/` || (origem.protocol !== "https:" && origem.hostname !== "localhost"))
  ) {
    throw new Error("GUIMARAES_PASSKEY_ORIGEM deve ser uma origem HTTPS sem caminho.");
  }
  const ativa = !!origem && (deps.repo.modo === "postgres" || origem.hostname === "localhost");
  const rpID = origem?.hostname ?? "";
  const erro = (reply: FastifyReply) =>
    reply.code(401).send({ erro: "Não foi possível usar a passkey. Entre com sua senha ou tente novamente." });
  const onRequest = async (req: { method: string; headers: { origin?: string } }, reply: FastifyReply) => {
    reply.header("cache-control", "no-store");
    if (!ativa) return reply.code(404).send({ erro: "Passkeys indisponíveis neste endereço." });
    if (req.method !== "GET" && req.headers.origin !== origem!.origin) return erro(reply);
  };
  const opcoes = { onRequest, bodyLimit: 24 * 1024 };
  const confirmacao = z.object({ id: z.uuid() }).strict();
  const dadosComuns = z.object({ clientDataJSON: z.base64url().max(6000) });
  const cadastro = respostaSchema.extend({
    response: dadosComuns.extend({ attestationObject: z.base64url().max(20000) }).passthrough(),
  });
  const entrada = respostaSchema.extend({
    response: dadosComuns
      .extend({
        authenticatorData: z.base64url().max(8000),
        signature: z.base64url().max(8000),
        userHandle: z.base64url().max(200).optional(),
      })
      .passthrough(),
  });

  app.get(`${base}/capacidade`, async (_req, reply) => {
    reply.header("cache-control", "no-store");
    return { origem: ativa ? origem!.origin : null };
  });

  app.get(base, opcoes, async (req, reply) => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s?.versaoUsuario) return erro(reply);
    const chaves = await deps.repo.transacao(s.tenantId, (tx) => tx.listar<Chave>(tipoChave));
    return chaves
      .filter((c) => c.site === s.site && c.usuarioId === s.usuarioId && c.versao === s.versaoUsuario)
      .map(({ id, nome, criadaEm }) => ({ id, nome, criadaEm }));
  });

  app.post(`${base}/cadastro/iniciar`, opcoes, async (req, reply) => {
    const s = await deps.sessao(req.headers.authorization);
    const b = z
      .object({ senha: z.string().min(1).max(200), codigo: z.string().max(32).optional() })
      .strict()
      .safeParse(req.body);
    if (!s?.versaoUsuario || !b.success) return erro(reply);
    const atual = await deps.usuarios.validar(s.tenantId, s.site, s.usuarioId, s.versaoUsuario);
    if (
      !atual ||
      (await deps.usuarios.autenticar(s.tenantId, s.site, atual.login, b.data.senha, b.data.codigo))?.id !== atual.id
    )
      return erro(reply);
    const chaves = await deps.repo.transacao(s.tenantId, (tx) => tx.listar<Chave>(tipoChave));
    const minhas = chaves.filter(
      (c) => c.site === s.site && c.usuarioId === s.usuarioId && c.versao === s.versaoUsuario,
    );
    if (minhas.length >= 8) return reply.code(409).send({ erro: "Remova uma passkey antes de cadastrar outra." });
    const options = await generateRegistrationOptions({
      rpName: "Guimarães",
      rpID,
      userName: atual.login,
      userID: new TextEncoder().encode(atual.id),
      attestationType: "none",
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
      excludeCredentials: minhas.map((c) => ({ id: c.id, transports: c.transportes })),
    });
    const id = randomUUID();
    await deps.repo.transacao(s.tenantId, async (tx) => {
      for (const d of await tx.listar<Desafio & { id: string }>(tipoDesafio)) {
        if (d.expira <= Date.now() || (d.usuario?.id === s.usuarioId && d.site === s.site))
          await tx.remover(tipoDesafio, d.id);
      }
      await tx.salvar(tipoDesafio, id, null, {
        id,
        valor: options.challenge,
        site: s.site,
        expira: Date.now() + duracao,
        usuario: { id: s.usuarioId, versao: s.versaoUsuario },
      });
    });
    return { id, options };
  });

  app.post(`${base}/cadastro/concluir`, opcoes, async (req, reply) => {
    const s = await deps.sessao(req.headers.authorization);
    const b = confirmacao.extend({ resposta: cadastro, nome: z.string().trim().min(1).max(80) }).safeParse(req.body);
    if (!s?.versaoUsuario || !b.success) return erro(reply);
    const criada = await deps.repo.transacao(s.tenantId, async (tx) => {
      const d = await tx.obter<Desafio>(tipoDesafio, b.data.id);
      if (!d || d.site !== s.site || d.usuario?.id !== s.usuarioId || d.usuario.versao !== s.versaoUsuario) return null;
      await tx.remover(tipoDesafio, b.data.id);
      if (d.expira <= Date.now()) return null;
      const u = await tx.obter<Usuario>("usuario", s.usuarioId);
      if (!u?.ativo || u.site !== s.site || u.versao !== s.versaoUsuario) return null;
      try {
        const r = await verifyRegistrationResponse({
          response: b.data.resposta as RegistrationResponseJSON,
          expectedChallenge: d.valor,
          expectedOrigin: origem!.origin,
          expectedRPID: rpID,
          requireUserVerification: true,
        });
        if (!r.verified) return null;
        const c = r.registrationInfo.credential;
        const chaveId = `${s.site}:${c.id}`;
        if (await tx.obter(tipoChave, chaveId)) return null;
        const lista = await tx.listar<Chave>(tipoChave);
        for (const antiga of lista)
          if (antiga.site === s.site && antiga.usuarioId === s.usuarioId && antiga.versao !== u.versao)
            await tx.remover(tipoChave, `${antiga.site}:${antiga.id}`);
        if (
          lista.filter(
            (chave) => chave.site === s.site && chave.usuarioId === s.usuarioId && chave.versao === s.versaoUsuario,
          ).length >= 8
        )
          return null;
        const chave: Chave = {
          id: c.id,
          site: s.site,
          usuarioId: s.usuarioId,
          versao: u.versao,
          publica: Buffer.from(c.publicKey).toString("base64url"),
          contador: c.counter,
          criadaEm: new Date().toISOString(),
          nome: b.data.nome,
          transportes: c.transports,
        };
        await tx.salvar(tipoChave, chaveId, null, chave);
        await tx.salvar("auditoria", randomUUID(), null, {
          ator: s.usuarioId,
          acao: "passkey_cadastrada",
          alvo: s.usuarioId,
          em: chave.criadaEm,
        });
        return { id: chave.id, nome: chave.nome, criadaEm: chave.criadaEm };
      } catch {
        return null;
      }
    });
    return criada ?? erro(reply);
  });

  app.post(`${base}/remover`, opcoes, async (req, reply) => {
    const s = await deps.sessao(req.headers.authorization);
    const b = z
      .object({ id: z.base64url().max(1500), senha: z.string().min(1).max(200), codigo: z.string().max(32).optional() })
      .strict()
      .safeParse(req.body);
    if (!s?.versaoUsuario || !b.success) return erro(reply);
    const atual = await deps.usuarios.validar(s.tenantId, s.site, s.usuarioId, s.versaoUsuario);
    if (
      !atual ||
      (await deps.usuarios.autenticar(s.tenantId, s.site, atual.login, b.data.senha, b.data.codigo))?.id !== atual.id
    )
      return erro(reply);
    await deps.repo.transacao(s.tenantId, async (tx) => {
      const chaveId = `${s.site}:${b.data.id}`;
      const c = await tx.obter<Chave>(tipoChave, chaveId);
      if (!c || c.usuarioId !== s.usuarioId) return;
      await tx.remover(tipoChave, chaveId);
      await tx.salvar("auditoria", randomUUID(), null, {
        ator: s.usuarioId,
        acao: "passkey_removida",
        alvo: s.usuarioId,
        em: new Date().toISOString(),
      });
    });
    return { ok: true };
  });

  app.post(`${base}/entrada/iniciar`, opcoes, async (req, reply) => {
    const b = z
      .object({ site: z.string().min(2).max(120) })
      .strict()
      .safeParse(req.body);
    const site = b.success ? await deps.resolverSite(b.data.site) : null;
    if (!site) return erro(reply);
    const options = await generateAuthenticationOptions({ rpID, userVerification: "required" });
    const id = randomUUID();
    const agora = Date.now();
    const limite = `${site.tenantId}:${req.ip}`;
    const janela = tentativas.get(limite);
    const atual = janela && janela.expira > agora ? janela : { expira: agora + duracao, usos: 0 };
    if (tentativas.size >= 5000)
      for (const [id, anterior] of tentativas) if (anterior.expira <= agora) tentativas.delete(id);
    if (atual.usos >= 10 || (!janela && tentativas.size >= 5000))
      return reply.code(429).send({ erro: "Muitas tentativas. Aguarde cinco minutos." });
    tentativas.set(limite, { ...atual, usos: atual.usos + 1 });
    const criado = await deps.repo.transacao(site.tenantId, async (tx) => {
      const desafios = await tx.listar<Desafio & { id: string }>(tipoDesafio);
      if (desafios.filter((d) => d.expira > agora).length >= 2000) return false;
      for (const d of desafios) if (d.expira <= agora) await tx.remover(tipoDesafio, d.id);
      await tx.salvar(tipoDesafio, id, null, {
        id,
        valor: options.challenge,
        site: site.chave,
        expira: agora + duracao,
      });
      return true;
    });
    return criado ? { id, options } : reply.code(429).send({ erro: "Muitas tentativas. Aguarde cinco minutos." });
  });

  app.post(`${base}/entrada/concluir`, opcoes, async (req, reply) => {
    const b = confirmacao.extend({ resposta: entrada, site: z.string().min(2).max(120) }).safeParse(req.body);
    if (!b.success) return erro(reply);
    const site = await deps.resolverSite(b.data.site);
    if (!site) return erro(reply);
    const usuario = await deps.repo.transacao(site.tenantId, async (tx) => {
      const d = await tx.obter<Desafio>(tipoDesafio, b.data.id);
      if (!d || d.site !== site.chave || d.usuario) return null;
      await tx.remover(tipoDesafio, b.data.id);
      if (d.expira <= Date.now()) return null;
      const chaveId = `${site.chave}:${b.data.resposta.id}`;
      const c = await tx.obter<Chave>(tipoChave, chaveId);
      if (!c) return null;
      const u = await tx.obter<Usuario>("usuario", c.usuarioId);
      if (!u?.ativo || u.site !== site.chave || c.versao !== u.versao) return null;
      try {
        const response = b.data.resposta as AuthenticationResponseJSON;
        const userHandle = response.response.userHandle;
        if (userHandle !== Buffer.from(u.id).toString("base64url")) return null;
        const r = await verifyAuthenticationResponse({
          response,
          credential: {
            id: c.id,
            publicKey: new Uint8Array(Buffer.from(c.publica, "base64url")),
            counter: c.contador,
            transports: c.transportes,
          },
          expectedChallenge: d.valor,
          expectedOrigin: origem!.origin,
          expectedRPID: rpID,
          requireUserVerification: true,
        });
        if (!r.verified) return null;
        await tx.salvar(tipoChave, chaveId, null, { ...c, contador: r.authenticationInfo.newCounter });
        const { senhaHash: _senha, ...publico } = u;
        return publico;
      } catch {
        return null;
      }
    });
    return usuario ? deps.emitir(site.tenantId, site.chave, usuario) : erro(reply);
  });
}
