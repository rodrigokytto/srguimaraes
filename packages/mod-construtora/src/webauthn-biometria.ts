import { createHash, createPublicKey, randomBytes, randomUUID, verify } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { calcularHashSha256Canonico, normalizarTenantUuid } from "./repositorio-helper.ts";

export interface DesafioWebAuthn {
  id: string;
  tenantId: string;
  usuarioId: string;
  acao: string;
  challenge: string;
  rpId: string;
  criadoEm: string;
  expiraEm: string;
}

export interface CredencialWebAuthn {
  id: string;
  tenantId: string;
  usuarioId: string;
  credentialId: string;
  publicKeySpkiBase64?: string;
  algoritmo: number;
  dispositivoNome: string;
  signCount: number;
  criadoEm: string;
}

export const entradaGerarDesafioWebAuthn = z.object({
  acao: z.string().min(2).default("aprovacao_executiva"),
  rpId: z.string().min(1).default("nossaguimaraes.kytto.com.br"),
});

export const entradaRegistrarWebAuthn = z.object({
  desafioId: z.string().min(1),
  credentialId: z.string().min(4),
  clientDataJSON: z.string().min(16),
  publicKeySpkiBase64: z.string().optional(),
  algoritmo: z.number().int().default(-7),
  dispositivoNome: z.string().default("Autenticador FIDO2 / Passkey"),
});

export const entradaVerificarWebAuthn = z.object({
  desafioId: z.string().min(1),
  credentialId: z.string().min(4),
  clientDataJSON: z.string().min(16),
  authenticatorData: z.string().min(32),
  signature: z.string().min(16),
});

// biome-ignore lint/complexity/noStaticOnlyClass: servico WebAuthn persistido em RepositorioRegistros
export class ServicoWebAuthnBiometria {
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    if (repo) {
      ServicoWebAuthnBiometria.repo = repo;
    }
  }

  static async gerarDesafio(
    tenantId: string,
    usuarioId: string,
    entrada?: Partial<z.infer<typeof entradaGerarDesafioWebAuthn>>,
  ): Promise<DesafioWebAuthn> {
    if (!usuarioId || (entrada?.rpId && entrada.rpId !== "nossaguimaraes.kytto.com.br")) {
      throw new Error("Usuário ou domínio WebAuthn não autorizado.");
    }
    const tUuid = normalizarTenantUuid(tenantId);
    const agora = new Date();
    const expira = new Date(agora.getTime() + 5 * 60 * 1000);
    const desafio: DesafioWebAuthn = {
      id: randomUUID(),
      tenantId,
      usuarioId,
      acao: entrada?.acao || "aprovacao_executiva",
      challenge: randomBytes(32).toString("base64url"),
      rpId: entrada?.rpId || "nossaguimaraes.kytto.com.br",
      criadoEm: agora.toISOString(),
      expiraEm: expira.toISOString(),
    };
    await ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("webauthn_desafio", desafio.id, null, desafio);
    });
    return desafio;
  }

  static async registrarCredencial(
    tenantId: string,
    usuarioId: string,
    entrada: z.infer<typeof entradaRegistrarWebAuthn>,
  ): Promise<CredencialWebAuthn & { comprovanteHashSha256: string }> {
    const tUuid = normalizarTenantUuid(tenantId);
    // Desafio de uso único: sai numa transação própria, antes das conferências, para não voltar se uma delas falhar.
    const consumido = await ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) => {
      const d = await tx.obter<DesafioWebAuthn>("webauthn_desafio", entrada.desafioId);
      if (d) await tx.remover("webauthn_desafio", d.id);
      return d;
    });
    return ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) => {
      const desafio = consumido;
      if (!desafio) {
        throw new Error("Desafio WebAuthn não encontrado ou já utilizado.");
      }
      if (
        desafio.tenantId !== tenantId ||
        desafio.usuarioId !== usuarioId ||
        desafio.rpId !== "nossaguimaraes.kytto.com.br"
      ) {
        throw new Error("Desafio WebAuthn não pertence ao usuário ou domínio esperado.");
      }
      if (!Number.isFinite(Date.parse(desafio.expiraEm)) || new Date(desafio.expiraEm).getTime() <= Date.now()) {
        throw new Error("Desafio WebAuthn expirado.");
      }
      const clientDataRaw = Buffer.from(entrada.clientDataJSON, "base64url").toString("utf8");
      const clientData = JSON.parse(clientDataRaw) as {
        type?: string;
        challenge?: string;
        origin?: string;
        crossOrigin?: boolean;
      };
      if (clientData.origin !== "https://nossaguimaraes.kytto.com.br" || clientData.crossOrigin === true) {
        throw new Error("Origem WebAuthn não autorizada.");
      }
      if (clientData.type !== "webauthn.create") {
        throw new Error(`Tipo de cerimônia WebAuthn inválido: ${clientData.type ?? "desconhecido"}`);
      }
      if (clientData.challenge !== desafio.challenge) {
        throw new Error("Challenge do clientDataJSON diverge do desafio emitido pelo servidor.");
      }
      if (desafio.acao !== "registro_passkey" || !entrada.publicKeySpkiBase64 || entrada.algoritmo !== -7) {
        throw new Error("Registro exige desafio próprio e chave pública ES256.");
      }
      const chave = createPublicKey({
        key: Buffer.from(entrada.publicKeySpkiBase64, "base64"),
        format: "der",
        type: "spki",
      });
      if (chave.asymmetricKeyType !== "ec" || chave.asymmetricKeyDetails?.namedCurve !== "prime256v1")
        throw new Error("Chave WebAuthn incompatível.");
      if (await tx.obter("webauthn_credencial", entrada.credentialId)) throw new Error("Credencial já cadastrada.");

      const credencial: CredencialWebAuthn = {
        id: randomUUID(),
        tenantId,
        usuarioId,
        credentialId: entrada.credentialId,
        publicKeySpkiBase64: entrada.publicKeySpkiBase64,
        algoritmo: entrada.algoritmo,
        dispositivoNome: entrada.dispositivoNome,
        signCount: 0,
        criadoEm: new Date().toISOString(),
      };
      await tx.salvar("webauthn_credencial", credencial.credentialId, null, credencial);

      const comprovanteHashSha256 = calcularHashSha256Canonico({
        credentialId: credencial.credentialId,
        clientDataJSON: entrada.clientDataJSON,
        usuarioId,
        criadoEm: credencial.criadoEm,
      });
      return { ...credencial, comprovanteHashSha256 };
    });
  }

  static async verificarAssinatura(
    tenantId: string,
    usuarioId: string,
    entrada: z.infer<typeof entradaVerificarWebAuthn>,
  ) {
    const tUuid = normalizarTenantUuid(tenantId);
    // Desafio de uso único: sai numa transação própria, antes das conferências, para não voltar se uma delas falhar.
    const consumido = await ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) => {
      const d = await tx.obter<DesafioWebAuthn>("webauthn_desafio", entrada.desafioId);
      if (d) await tx.remover("webauthn_desafio", d.id);
      return d;
    });
    return ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) => {
      const desafio = consumido;
      if (!desafio) {
        throw new Error("Desafio WebAuthn não encontrado ou já consumido.");
      }
      if (
        desafio.tenantId !== tenantId ||
        desafio.usuarioId !== usuarioId ||
        desafio.rpId !== "nossaguimaraes.kytto.com.br"
      ) {
        throw new Error("Desafio WebAuthn não pertence ao usuário ou domínio esperado.");
      }
      if (!Number.isFinite(Date.parse(desafio.expiraEm)) || new Date(desafio.expiraEm).getTime() <= Date.now()) {
        throw new Error("Desafio WebAuthn expirado.");
      }

      const clientDataBuf = Buffer.from(entrada.clientDataJSON, "base64url");
      const clientData = JSON.parse(clientDataBuf.toString("utf8")) as {
        type?: string;
        challenge?: string;
        origin?: string;
        crossOrigin?: boolean;
      };
      if (clientData.origin !== "https://nossaguimaraes.kytto.com.br" || clientData.crossOrigin === true) {
        throw new Error("Origem WebAuthn não autorizada.");
      }
      if (clientData.type !== "webauthn.get") {
        throw new Error(`Tipo de asserção WebAuthn inválido: ${clientData.type ?? "desconhecido"}`);
      }
      if (clientData.challenge !== desafio.challenge) {
        throw new Error("Challenge da asserção WebAuthn diverge do desafio emitido pelo servidor.");
      }

      const authDataBuf = Buffer.from(entrada.authenticatorData, "base64url");
      if (authDataBuf.length < 37) {
        throw new Error("authenticatorData WebAuthn truncado (< 37 bytes).");
      }
      if (!authDataBuf.subarray(0, 32).equals(createHash("sha256").update(desafio.rpId).digest()))
        throw new Error("rpIdHash WebAuthn inválido.");
      const flags = authDataBuf[32] ?? 0;
      const userPresent = (flags & 0x01) !== 0;
      const userVerified = (flags & 0x04) !== 0;
      if (!userPresent || !userVerified) {
        throw new Error("Flag User Present (UP) ausente no authenticatorData WebAuthn.");
      }
      const signCount = authDataBuf.readUInt32BE(33);

      const credencial = await tx.obter<CredencialWebAuthn>("webauthn_credencial", entrada.credentialId);
      if (
        !credencial?.publicKeySpkiBase64 ||
        credencial.tenantId !== tenantId ||
        credencial.usuarioId !== usuarioId ||
        credencial.algoritmo !== -7
      ) {
        throw new Error("Credencial WebAuthn desconhecida ou não autorizada.");
      }
      if ((signCount > 0 || credencial.signCount > 0) && signCount <= credencial.signCount)
        throw new Error("Contador WebAuthn reutilizado.");
      let assinaturaCriptograficaValida = false;
      if (credencial?.publicKeySpkiBase64) {
        const clientDataHash = createHash("sha256").update(clientDataBuf).digest();
        const signedData = Buffer.concat([authDataBuf, clientDataHash]);
        const pubKeyDer = Buffer.from(credencial.publicKeySpkiBase64, "base64");
        const keyObj = createPublicKey({ key: pubKeyDer, format: "der", type: "spki" });
        const sigBuf = Buffer.from(entrada.signature, "base64url");
        assinaturaCriptograficaValida = verify("sha256", signedData, keyObj, sigBuf);
        if (!assinaturaCriptograficaValida) {
          throw new Error("Assinatura criptográfica WebAuthn inválida para a chave pública registrada.");
        }
        credencial.signCount = Math.max(credencial.signCount, signCount);
        await tx.salvar("webauthn_credencial", credencial.credentialId, null, credencial);
      }

      const verificadoEm = new Date().toISOString();
      const comprovanteHashSha256 = calcularHashSha256Canonico({
        desafioId: desafio.id,
        credentialId: entrada.credentialId,
        authenticatorData: entrada.authenticatorData,
        clientDataJSON: entrada.clientDataJSON,
        signature: entrada.signature,
        verificadoEm,
      });

      const registroAuditoria = {
        id: randomUUID(),
        tenantId,
        usuarioId,
        acao: desafio.acao,
        credentialId: entrada.credentialId,
        userPresent,
        userVerified,
        assinaturaCriptograficaValida,
        signCount,
        comprovanteHashSha256,
        verificadoEm,
      };
      await tx.salvar("webauthn_auditoria", registroAuditoria.id, null, registroAuditoria);

      return {
        verificado: true,
        metodo: "webauthn_fido2_verificado" as const,
        credentialId: entrada.credentialId,
        userPresent,
        userVerified,
        assinaturaCriptograficaValida,
        signCount,
        comprovanteHashSha256,
        verificadoEm,
      };
    });
  }

  static async listarCredenciais(tenantId: string, usuarioId?: string): Promise<CredencialWebAuthn[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const todas = await ServicoWebAuthnBiometria.repo.transacao(tUuid, async (tx) =>
      tx.listar<CredencialWebAuthn>("webauthn_credencial"),
    );
    return usuarioId ? todas.filter((c) => c.usuarioId === usuarioId) : todas;
  }
}
