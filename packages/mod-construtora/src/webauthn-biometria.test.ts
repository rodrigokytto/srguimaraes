import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ServicoWebAuthnBiometria } from "./webauthn-biometria.js";

describe("ServicoWebAuthnBiometria (FIDO2 / WebAuthn real com ECDSA P-256)", () => {
  it("gera desafio criptográfico, registra chave pública P-256 e valida assinatura real", async () => {
    const tenantId = "tenant-webauthn-real";
    const usuarioId = "usr-rodrigo-goncalves";

    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
    });
    const publicKeySpkiBase64 = publicKey.export({ format: "der", type: "spki" }).toString("base64");

    // 1. Cerimônia de Registro (navigator.credentials.create)
    const desafioReg = await ServicoWebAuthnBiometria.gerarDesafio(tenantId, usuarioId, {
      acao: "registro_passkey",
      rpId: "nossaguimaraes.kytto.com.br",
    });
    expect(desafioReg.challenge.length).toBeGreaterThan(20);

    const clientDataCreate = Buffer.from(
      JSON.stringify({
        type: "webauthn.create",
        challenge: desafioReg.challenge,
        origin: "https://nossaguimaraes.kytto.com.br",
      }),
      "utf8",
    ).toString("base64url");

    const cred = await ServicoWebAuthnBiometria.registrarCredencial(tenantId, usuarioId, {
      desafioId: desafioReg.id,
      credentialId: "cred-fido2-001",
      clientDataJSON: clientDataCreate,
      publicKeySpkiBase64,
      algoritmo: -7,
      dispositivoNome: "MacBook Pro Touch ID",
    });
    expect(cred.credentialId).toBe("cred-fido2-001");
    expect(cred.comprovanteHashSha256).toMatch(/^[a-f0-9]{64}$/);

    // 2. Cerimônia de Asserção (navigator.credentials.get)
    const desafioAuth = await ServicoWebAuthnBiometria.gerarDesafio(tenantId, usuarioId, {
      acao: "aprovar_pedido_compra",
      rpId: "nossaguimaraes.kytto.com.br",
    });

    const clientDataGetBuf = Buffer.from(
      JSON.stringify({
        type: "webauthn.get",
        challenge: desafioAuth.challenge,
        origin: "https://nossaguimaraes.kytto.com.br",
      }),
      "utf8",
    );

    const rpIdHash = createHash("sha256").update("nossaguimaraes.kytto.com.br").digest();
    const flags = Buffer.from([0x05]); // UP (0x01) + UV (0x04)
    const signCount = Buffer.alloc(4);
    signCount.writeUInt32BE(1, 0);
    const authDataBuf = Buffer.concat([rpIdHash, flags, signCount]);

    const clientDataHash = createHash("sha256").update(clientDataGetBuf).digest();
    const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
    const signatureBuf = sign("sha256", signedPayload, privateKey);

    const verificado = await ServicoWebAuthnBiometria.verificarAssinatura(tenantId, usuarioId, {
      desafioId: desafioAuth.id,
      credentialId: "cred-fido2-001",
      clientDataJSON: clientDataGetBuf.toString("base64url"),
      authenticatorData: authDataBuf.toString("base64url"),
      signature: signatureBuf.toString("base64url"),
    });

    expect(verificado.verificado).toBe(true);
    expect(verificado.assinaturaCriptograficaValida).toBe(true);
    expect(verificado.userPresent).toBe(true);
    expect(verificado.userVerified).toBe(true);
    expect(verificado.comprovanteHashSha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
