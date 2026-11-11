import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, expect, it } from "vitest";
import { ServicoWebAuthnBiometria as S } from "./webauthn-biometria.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const usuario = "usuario-teste";
const rp = "nossacasa.kytto.com.br";
beforeEach(() => S.configurarRepositorio(new RegistrosMemoria()));
async function preparar(
  op: {
    origem?: string;
    dominio?: string;
    flags?: number;
    desconhecida?: boolean;
    usuario?: string;
    contador?: number;
  } = {},
) {
  const par = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const reg = await S.gerarDesafio(tenant, usuario, { acao: "registro_passkey" });
  await S.registrarCredencial(tenant, usuario, {
    desafioId: reg.id,
    credentialId: "cred-teste",
    clientDataJSON: Buffer.from(
      JSON.stringify({ type: "webauthn.create", challenge: reg.challenge, origin: `https://${rp}` }),
    ).toString("base64url"),
    publicKeySpkiBase64: par.publicKey.export({ format: "der", type: "spki" }).toString("base64"),
    algoritmo: -7,
    dispositivoNome: "Teste",
  });
  const d = await S.gerarDesafio(tenant, usuario);
  const cd = Buffer.from(
    JSON.stringify({ type: "webauthn.get", challenge: d.challenge, origin: op.origem ?? `https://${rp}` }),
  );
  const ad = Buffer.alloc(37);
  createHash("sha256")
    .update(op.dominio ?? rp)
    .digest()
    .copy(ad);
  ad[32] = op.flags ?? 5;
  ad.writeUInt32BE(op.contador ?? 1, 33);
  const entrada = {
    desafioId: d.id,
    credentialId: op.desconhecida ? "desconhecida" : "cred-teste",
    clientDataJSON: cd.toString("base64url"),
    authenticatorData: ad.toString("base64url"),
    signature: sign("sha256", Buffer.concat([ad, createHash("sha256").update(cd).digest()]), par.privateKey).toString(
      "base64url",
    ),
  };
  return () => S.verificarAssinatura(tenant, op.usuario ?? usuario, entrada);
}
it.each([
  { desconhecida: true },
  { origem: "https://invalido.example" },
  { dominio: "invalido.example" },
  { flags: 1 },
  { usuario: "outro-usuario" },
])("rejeita prova inválida %j", async (op) => {
  const executar = await preparar(op);
  await expect(executar()).rejects.toThrow();
});
it("aceita assinatura válida uma única vez", async () => {
  const executar = await preparar();
  await expect(executar()).resolves.toMatchObject({ verificado: true, assinaturaCriptograficaValida: true });
  await expect(executar()).rejects.toThrow();
});
it("não aceita domínio definido pelo solicitante", async () => {
  await expect(S.gerarDesafio(tenant, usuario, { rpId: "invalido.example" })).rejects.toThrow();
});
it("desafio recusado não pode ser reenviado com outra resposta", async () => {
  // Primeiro envio com origem errada falha; o mesmo desafio não pode ser aproveitado numa segunda tentativa.
  const comOrigemErrada = await preparar({ origem: "https://invalido.example" });
  await expect(comOrigemErrada()).rejects.toThrow("Origem");
  await expect(comOrigemErrada()).rejects.toThrow("não encontrado");
});
