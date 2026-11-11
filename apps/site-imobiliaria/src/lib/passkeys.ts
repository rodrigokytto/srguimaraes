import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { guardarTokenPainel, lerTokenPainel, SITE } from "./api";

async function requisitar<T>(rota: string, dados?: unknown, autenticado = false) {
  const resposta = await fetch(`/painel/passkeys${rota}`, {
    method: dados ? "POST" : "GET",
    headers: {
      ...(dados ? { "content-type": "application/json" } : {}),
      ...(autenticado ? { authorization: `Bearer ${lerTokenPainel() ?? ""}` } : {}),
    },
    body: dados ? JSON.stringify(dados) : undefined,
  });
  const json = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(json.erro ?? "Não foi possível usar a passkey.");
  return json as T;
}

export async function passkeysDisponiveis() {
  if (!window.isSecureContext || !window.PublicKeyCredential) return false;
  const { origem } = await requisitar<{ origem: string | null }>("/capacidade");
  return origem === window.location.origin;
}
export async function entrarComPasskey() {
  const { startAuthentication } = await import("@simplewebauthn/browser");
  const { id, options } = await requisitar<{ id: string; options: PublicKeyCredentialRequestOptionsJSON }>(
    "/entrada/iniciar",
    { site: SITE },
  );
  const resposta = await startAuthentication({ optionsJSON: options });
  const r = await requisitar<{ token: string; expiraEm: number }>("/entrada/concluir", { site: SITE, id, resposta });
  guardarTokenPainel(r.token, r.expiraEm);
}

type Passkey = { id: string; nome: string; criadaEm: string };
export const listarPasskeys = () => requisitar<Passkey[]>("", undefined, true);
export async function cadastrarPasskey(nome: string, senha: string, codigo?: string) {
  const { startRegistration } = await import("@simplewebauthn/browser");
  const { id, options } = await requisitar<{ id: string; options: PublicKeyCredentialCreationOptionsJSON }>(
    "/cadastro/iniciar",
    { senha, codigo: codigo || undefined },
    true,
  );
  const resposta = await startRegistration({ optionsJSON: options });
  return requisitar<Passkey>("/cadastro/concluir", { id, nome, resposta }, true);
}
export const removerPasskey = (id: string, senha: string, codigo?: string) =>
  requisitar<{ ok: boolean }>("/remover", { id, senha, codigo: codigo || undefined }, true);
