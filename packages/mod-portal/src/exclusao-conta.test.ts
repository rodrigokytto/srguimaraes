import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

const e = {
  tenant: "00000000-0000-4000-8000-000000000001",
  empresa: "00000000-0000-4000-8000-0000000000e1",
  ator: "equipe-ficticia",
};
const SENHA = "Senha-cliente-ficticia-exclusao";

async function clienteAtivo() {
  const repo = new RegistrosMemoria();
  const portal = new ServicoPortal(repo, false);
  const { cliente, codigo } = await portal.convidar(e, {
    nome: "Cliente Fictício Exclusão",
    login: "exclusao-ficticia",
    papel: "locatario",
  });
  await portal.ativar(e.tenant, e.empresa, codigo, SENHA);
  const s = await portal.entrar(e.tenant, e.empresa, "exclusao-ficticia", SENHA);
  const sessao = await portal.validar(s!.token);
  return { repo, portal, cliente, token: s!.token, sessao: sessao! };
}

describe("exclusão da conta pelo próprio cliente (App Store 5.1.1(v))", () => {
  it("exige a senha atual", async () => {
    const { portal, sessao } = await clienteAtivo();
    await expect(portal.excluirConta(sessao, "senha-errada-ficticia")).rejects.toThrow("Senha incorreta");
  });

  it("encerra todas as sessões, apaga credenciais e libera o login", async () => {
    const { repo, portal, cliente, token, sessao } = await clienteAtivo();
    const outra = await portal.entrar(e.tenant, e.empresa, "exclusao-ficticia", SENHA);
    const r = await portal.excluirConta(sessao, SENHA);
    expect(r.ok).toBe(true);
    expect(await portal.validar(token)).toBeNull();
    expect(await portal.validar(outra!.token)).toBeNull();
    expect(await portal.entrar(e.tenant, e.empresa, "exclusao-ficticia", SENHA)).toBeNull();
    const guardado = await repo.transacao(e.tenant, (tx) =>
      tx.obter<Record<string, unknown>>("cliente", cliente.id, e.empresa),
    );
    expect(guardado).toMatchObject({ ativo: false, login: `excluido-${cliente.id}` });
    expect(guardado).not.toHaveProperty("senhaHash");
    expect(guardado).not.toHaveProperty("conviteHash");
    expect(guardado?.contaExcluidaEm).toBeTruthy();
    const auditoria = await repo.transacao(e.tenant, (tx) =>
      tx.listar<{ acao: string; alvo: string }>("auditoria", e.empresa),
    );
    expect(auditoria.some((a) => a.acao === "cliente.conta.excluida" && a.alvo === cliente.id)).toBe(true);
  });

  it("o login fica livre para um novo convite; a conta excluída não é reativada", async () => {
    const { portal, cliente, sessao } = await clienteAtivo();
    await portal.excluirConta(sessao, SENHA);
    await expect(portal.reativarCliente(e, cliente.id)).rejects.toThrow("excluiu a própria conta");
    const novo = await portal.convidar(e, {
      nome: "Cliente Fictício Volta",
      login: "exclusao-ficticia",
      papel: "locatario",
    });
    expect(novo.cliente.id).not.toBe(cliente.id);
  });
});
